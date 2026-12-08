"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProjectStage } from "@/types";
import { appConfig } from "@/lib/config";

// ---------- Flow ----------
// Work implementation (upar se neeche): Super Admin -> PM -> Asst PM -> Jr Eng -> Sr Eng -> Supervisor -> Contractor -> Labour
export const WORK_FLOW = [
  "Super Admin", "Project Manager", "Assistant Project Manager", "Junior Engineer",
  "Senior Engineer", "Supervisor", "Contractor", "Labour",
];

// Reverse check / approval (neeche se upar): har role apni checklist poori karke approve karta hai,
// uske baad hi agla role check kar sakta hai.
export const EXECUTION_ROLES = ["Labour", "Contractor"]; // kaam karte hain (approve nahi), activities se status
export const REVIEW_CHAIN = [
  "Supervisor", "Junior Engineer", "Senior Engineer", "Assistant Project Manager", "Project Manager", "Super Admin",
];

export const shortRole = (r: string) =>
  ({ "Assistant Project Manager": "Asst PM", "Project Manager": "PM", "Junior Engineer": "Jr Engineer", "Senior Engineer": "Sr Engineer" })[r] ?? r;

// ---------- Checklist points ----------
export type Point = { id: string; text: string };

// Stage ke hisaab se: kis basis par approve karna hai (har reviewer ko same technical points)
const stagePoints: Record<string, string[]> = {
  RCC: ["Rebar spacing & cover as per drawing", "Concrete cube test results within grade", "Shuttering / formwork alignment & level", "Curing record maintained"],
  "Floor Finishing": ["Surface level & slope checked (water test)", "Tile / screed bonding - no hollow sound", "Joints, grouting & skirting alignment", "Finish matches approved sample"],
  Electricals: ["Conduit & wiring as per approved layout", "Earthing resistance tested", "DB / MCB rating & labelling correct", "Insulation & continuity test passed"],
  "Interior & Services": ["Plumbing pressure test passed", "Ceiling / paint finish - no patches", "Fixtures & fittings installed as per BOQ", "Fire safety equipment installed & tagged"],
  Handover: ["Snag list closed", "Final cleaning done", "As-built drawings & NOC documents ready", "Client walkthrough signed"],
};

// Role ke hisaab se: us role ko extra kya dekhna hai
const rolePoints: Record<string, string[]> = {
  Supervisor: ["All activities of this stage completed on site", "Labour & contractor work verified physically", "Safety rules followed (PPE, barricading)"],
  "Junior Engineer": ["Supervisor's checklist verified", "Measurements checked against drawing", "Material test certificates available"],
  "Senior Engineer": ["Junior Engineer's findings reviewed", "Quality & structural parameters within tolerance", "No open issue on this stage"],
  "Assistant Project Manager": ["Engineer approvals verified", "Timeline & delay reasons updated", "Contractor measurement / quantity matches"],
  "Project Manager": ["Assistant PM review verified", "Stage ready for next stage to start", "Cost & schedule impact acceptable"],
  "Super Admin": ["Project Manager sign-off verified", "Overall quality & safety compliance", "Final stage closure approved"],
};

export function pointsFor(stage: string, role: string): Point[] {
  if (role === "Super Admin") return []; // Super Admin ki checklist nahi hoti, sirf final approve / reject
  const key = role.replace(/\W+/g, "").toLowerCase();
  return [...(stagePoints[stage] ?? []), ...(rolePoints[role] ?? [])].map((text, i) => ({ id: `${key}-${i}`, text }));
}

// ---------- State ----------
export type DecisionStatus = "approved" | "rejected" | "pending";
export type Decision = { status: DecisionStatus; reason?: string; date: string; by: string };
export type RaisedIssue = { id: string; title: string; role: string; date: string; pointId?: string; resolved?: boolean };
export type StatusUpdate = { role: string; text: string; date: string };

export type ReviewState = {
  checks: Record<string, string[]>;        // role -> ticked point ids
  decisions: Record<string, Decision>;     // role -> latest decision
  updates: StatusUpdate[];
  issues: RaisedIssue[];
};

const empty: ReviewState = { checks: {}, decisions: {}, updates: [], issues: [] };
const EVENT = "stage-review-saved";
const keyOf = (projectId: string, stage: string) => `stage-review-v2-${projectId}-${stage}`;

const read = (k: string): ReviewState => {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(k) ?? "{}") };
  } catch {
    return empty;
  }
};

// Stage ka review state (browser me save, abhi backend nahi)
export function useStageReview(projectId: string, stage: string) {
  const k = keyOf(projectId, stage);
  const [state, setState] = useState<ReviewState>(empty);
  useEffect(() => {
    const load = () => setState(read(k));
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [k]);

  const update = useCallback(
    (fn: (s: ReviewState) => ReviewState) => {
      localStorage.setItem(k, JSON.stringify(fn(read(k))));
      window.dispatchEvent(new Event(EVENT));
    },
    [k],
  );
  return { state, update };
}

// Dummy data ka approval + browser me kiya gaya decision mila kar har role ka final status
export type RoleRow = { role: string; name: string; status: DecisionStatus; date?: string; reason?: string };

export function roleRows(stage: ProjectStage, state: ReviewState, adminName = "Rajesh Mehta"): RoleRow[] {
  // Logged-in role aur usse upar ke roles: dummy approval ignore, jab tak khud decision na ho tab tak pending + khali checklist
  const myIdx = REVIEW_CHAIN.indexOf(appConfig.reviewRole);
  return REVIEW_CHAIN.map((role, idx) => {
    const fresh = myIdx !== -1 && idx >= myIdx;
    const base = fresh ? undefined : stage.approvals.find((a) => a.role === role);
    const seed: RoleRow = base
      ? { role, name: base.name, status: base.status, date: base.date, reason: base.note }
      : { role, name: adminName, status: stage.status === "completed" && !fresh ? "approved" : "pending" };
    const d = state.decisions[role];
    return d ? { role, name: d.by, status: d.status, date: d.date, reason: d.reason } : seed;
  });
}

// Role ki checklist me kitne point tick hain (approved role ke saare tick maane jaate hain)
export function ticked(stage: string, row: RoleRow, state: ReviewState) {
  const pts = pointsFor(stage, row.role);
  const saved = state.checks[row.role] ?? [];
  return row.status === "approved" && !saved.length ? pts.map((p) => p.id) : saved;
}
