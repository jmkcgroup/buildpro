"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProjectStage } from "@/types";
import { appConfig } from "@/lib/config";
import { loadPhoto, type PhotoProof } from "@/components/camera-proof"; // do the work (no approvals), status comes from activities
export const REVIEW_CHAIN = [
  "Supervisor", "Junior Engineer", "Senior Engineer", "Assistant Project Manager", "Project Manager", "Super Admin",
];

export const shortRole = (r: string) =>
  ({ "Assistant Project Manager": "Asst PM", "Project Manager": "PM", "Junior Engineer": "Jr Engineer", "Senior Engineer": "Sr Engineer" })[r] ?? r;

// ---------- Checklist points ----------
export type Point = { id: string; text: string };

// By stage: the basis for approval (the same technical points for every reviewer)
const stagePoints: Record<string, string[]> = {
  RCC: ["Rebar spacing & cover as per drawing", "Concrete cube test results within grade", "Shuttering / formwork alignment & level", "Curing record maintained"],
  "Floor Finishing": ["Surface level & slope checked (water test)", "Tile / screed bonding - no hollow sound", "Joints, grouting & skirting alignment", "Finish matches approved sample"],
  Electricals: ["Conduit & wiring as per approved layout", "Earthing resistance tested", "DB / MCB rating & labelling correct", "Insulation & continuity test passed"],
  "Interior & Services": ["Plumbing pressure test passed", "Ceiling / paint finish - no patches", "Fixtures & fittings installed as per BOQ", "Fire safety equipment installed & tagged"],
  Handover: ["Snag list closed", "Final cleaning done", "As-built drawings & NOC documents ready", "Client walkthrough signed"],
};

// By role: what extra that role needs to see
const rolePoints: Record<string, string[]> = {
  Supervisor: ["All activities of this stage completed on site", "Labour & contractor work verified physically", "Safety rules followed (PPE, barricading)"],
  "Junior Engineer": ["Supervisor's checklist verified", "Measurements checked against drawing", "Material test certificates available"],
  "Senior Engineer": ["Junior Engineer's findings reviewed", "Quality & structural parameters within tolerance", "No open issue on this stage"],
  "Assistant Project Manager": ["Engineer approvals verified", "Timeline & delay reasons updated", "Contractor measurement / quantity matches"],
  "Project Manager": ["Assistant PM review verified", "Stage ready for next stage to start", "Cost & schedule impact acceptable"],
  "Super Admin": ["Project Manager sign-off verified", "Overall quality & safety compliance", "Final stage closure approved"],
};

export function pointsFor(stage: string, role: string): Point[] {
  if (role === "Super Admin") return []; // Super Admin has no checklist, only final approve / reject
  const key = role.replace(/\W+/g, "").toLowerCase();
  return [...(stagePoints[stage] ?? []), ...(rolePoints[role] ?? [])].map((text, i) => ({ id: `${key}-${i}`, text }));
}

// ---------- State ----------
export type DecisionStatus = "approved" | "rejected" | "pending";
export type Decision = { status: DecisionStatus; reason?: string; date: string; by: string; photo?: import("@/components/camera-proof").PhotoProof };
export type RaisedIssue = { id: string; title: string; role: string; date: string; pointId?: string; resolved?: boolean; photo?: import("@/components/camera-proof").PhotoProof; fixPhoto?: import("@/components/camera-proof").PhotoProof };
export type StatusUpdate = { role: string; text: string; date: string; photo?: import("@/components/camera-proof").PhotoProof };

export type ReviewState = {
  checks: Record<string, string[]>;        // role -> ticked point ids
  decisions: Record<string, Decision>;     // role -> latest decision
  updates: StatusUpdate[];
  issues: RaisedIssue[];
};

const empty: ReviewState = { checks: {}, decisions: {}, updates: [], issues: [] };
const EVENT = "stage-review-saved";

// Latest saved state; the server is shared by every dashboard
async function read(k: string): Promise<ReviewState> {
  const res = await fetch("/api/flow", { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load");
  return { ...empty, ...(await res.json()).reviews?.[k]?.state };
}

// Photos taken here live in this browser ("idb:..."): send the image itself so other dashboards can see it
async function withImages(s: ReviewState): Promise<ReviewState> {
  const image = async (p?: PhotoProof) => (p ? { ...p, src: await loadPhoto(p.src) } : undefined);
  return {
    ...s,
    decisions: Object.fromEntries(await Promise.all(Object.entries(s.decisions).map(async ([r, d]) => [r, { ...d, photo: await image(d.photo) }]))),
    updates: await Promise.all(s.updates.map(async (u) => ({ ...u, photo: await image(u.photo) }))),
    issues: await Promise.all(s.issues.map(async (i) => ({ ...i, photo: await image(i.photo), fixPhoto: await image(i.fixPhoto) }))),
  };
}

let queue: Promise<unknown> = Promise.resolve(); // saves run one after another

// Stage review state, shared by all dashboards (/api/flow)
export function useStageReview(projectId: string, stage: string, project: string) {
  const k = `${projectId}|${stage}`;
  const [state, setState] = useState<ReviewState>(empty);
  useEffect(() => {
    const load = () => { read(k).then(setState).catch(() => {}); };
    load();
    window.addEventListener(EVENT, load);
    window.addEventListener("focus", load);
    return () => { window.removeEventListener(EVENT, load); window.removeEventListener("focus", load); };
  }, [k]);

  const update = useCallback(
    (fn: (s: ReviewState) => ReviewState) => {
      setState(fn); // show at once, then save
      queue = queue.then(async () => {
        try {
          const body = { kind: "review", key: k, project, stage, state: await withImages(fn(await read(k))) };
          const res = await fetch("/api/flow", { method: "POST", body: JSON.stringify(body) });
          if (!res.ok) throw new Error("Could not save");
        } catch {
          window.alert("Could not save. Check that the server is running and try again.");
        }
        window.dispatchEvent(new Event(EVENT));
      });
    },
    [k, project, stage],
  );
  return { state, update };
}

// Final status of each role, combining dummy-data approval + decisions made in the browser
export type RoleRow = { role: string; name: string; status: DecisionStatus; date?: string; reason?: string; photo?: import("@/components/camera-proof").PhotoProof };

export function roleRows(stage: ProjectStage, state: ReviewState, adminName = "Rajesh Mehta"): RoleRow[] {
  // Logged-in role and the roles above it: dummy approval is ignored; stays pending + empty checklist until they decide themselves
  const myIdx = REVIEW_CHAIN.indexOf(appConfig.reviewRole);
  return REVIEW_CHAIN.map((role, idx) => {
    const fresh = myIdx !== -1 && idx >= myIdx;
    const base = fresh ? undefined : stage.approvals.find((a) => a.role === role);
    const seed: RoleRow = base
      ? { role, name: base.name, status: base.status, date: base.date, reason: base.note }
      : { role, name: adminName, status: stage.status === "completed" && !fresh ? "approved" : "pending" };
    const d = state.decisions[role];
    return d ? { role, name: d.by, status: d.status, date: d.date, reason: d.reason, photo: d.photo } : seed;
  });
}

// How many points are ticked in a role's checklist (all points of an approved role count as ticked)
export function ticked(stage: string, row: RoleRow, state: ReviewState) {
  const pts = pointsFor(stage, row.role);
  const saved = state.checks[row.role] ?? [];
  return row.status === "approved" && !saved.length ? pts.map((p) => p.id) : saved;
}
