"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, CircleCheck, CircleX, Clock, MessageSquarePlus, TriangleAlert } from "lucide-react";
import type { Issue, Project, ProjectStage } from "@/types";
import { getIssuesByProject } from "@/data/issues";
import { appConfig } from "@/lib/config";
import { CameraProof, ProofView, type PhotoProof } from "@/components/camera-proof";
import { readSiteItems, updateSiteItem, saveSiteItem, useSiteItems } from "@/lib/site-store";
import { DATA_AS_OF, formatDate, stageTint } from "@/lib/stages";
import {
  REVIEW_CHAIN, pointsFor, roleRows, shortRole, ticked, useStageReview,
  type DecisionStatus, type RoleRow,
} from "@/lib/stage-review";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";

const meta: Record<DecisionStatus, { label: string; tone: string; icon: typeof Check }> = {
  approved: { label: "Approved", tone: "bg-success/10 text-success", icon: CircleCheck },
  rejected: { label: "Rejected", tone: "bg-danger/10 text-danger", icon: CircleX },
  pending: { label: "Pending", tone: "bg-surface-muted text-muted", icon: Clock },
};

const today = () => DATA_AS_OF; // issue ages are counted from the demo data date
const realToday = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local

// id -> resolved, for every issue of this stage (checklist, site Issues tab and shared flow)
function useStageIssues(project: Project, stage: string, review: { id: string; resolved?: boolean }[]) {
  const [flow, setFlow] = useState<{ id: string; site: string; stage: string; resolved: boolean }[]>([]);
  useEffect(() => {
    const load = () => { fetch("/api/flow").then((r) => r.json()).then((d) => setFlow(d.issues)).catch(() => {}); };
    load();
    window.addEventListener("focus", load);
    window.addEventListener("flow-saved", load);
    return () => { window.removeEventListener("focus", load); window.removeEventListener("flow-saved", load); };
  }, []);
  const site = useSiteItems<Issue>("issues", project.id, getIssuesByProject(project.id));

  const all = new Map<string, boolean>(review.map((i) => [i.id, !!i.resolved]));
  for (const i of site) if (i.stage === stage) all.set(i.id, all.get(i.id) || i.status === "resolved" || i.status === "closed");
  for (const f of flow) if (f.stage === stage && (f.site === project.name || f.site.startsWith(`${project.name} · `))) all.set(f.id, f.resolved);
  return { total: all.size, open: [...all.values()].filter((done) => !done).length };
}

// Stage approval + checklist panel. Reverse flow: Labour -> Contractor -> Supervisor -> Jr -> Sr -> Asst PM -> PM -> Super Admin.
// The logged-in role (appConfig.reviewRole) can tick / approve / reject its checklist only on its own turn (when the previous role has approved).
export function StageReview({ project, stage, stageIndex }: { project: Project; stage: ProjectStage; stageIndex: number }) {
  const { state, update } = useStageReview(project.id, stage.name, project.name);
  const me = appConfig.reviewRole;
  const rows = roleRows(stage, state);
  const myIdx = rows.findIndex((r) => r.role === me);
  const turnIdx = rows.findIndex((r) => r.status !== "approved"); // whose turn it is now
  const [open, setOpen] = useState<string | null>(me);

  // Senior roles will not be shown: only own position and the roles below
  const visible = myIdx === -1 ? rows : rows.slice(0, myIdx + 1);
  const seen = new Set(visible.map((r) => r.role));
  const updates = state.updates.filter((u) => seen.has(u.role));
  const issues = state.issues.filter((u) => seen.has(u.role));

  const count = (s: DecisionStatus) => visible.filter((r) => r.status === s).length;
  const stageIssues = useStageIssues(project, stage.name, state.issues);

  return (
    <div className="border-t px-4 py-3" style={{ borderColor: `${stage.color}33` }}>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="text-muted">Approvals · {count("approved")} of {visible.length} approved</span>
        <span className="font-medium text-success">{count("approved")} approved</span>
        <span className="font-medium text-danger">{count("rejected")} rejected</span>
        <span className="font-medium text-muted">{count("pending")} pending</span>
      </div>

      {stageIssues.open > 0 && (
        <p className="mb-2 rounded-lg bg-warning/10 px-2.5 py-1.5 text-xs font-medium text-warning">
          {stageIssues.open} of {stageIssues.total} issues pending - resolve them before approving this stage.
        </p>
      )}
      {stageIssues.total > 0 && stageIssues.open === 0 && (
        <p className="mb-2 rounded-lg bg-success/10 px-2.5 py-1.5 text-xs font-medium text-success">
          All {stageIssues.total} issues resolved · {turnIdx === -1 ? "Final approval done" : `Ready for approval: ${rows[turnIdx].role}`}
        </p>
      )}

      {/* Checklist of each role */}
      <ul className="space-y-2">
        {visible.map((r, i) => (
          <RoleCard
            key={r.role}
            row={r}
            stage={stage}
            mine={i === myIdx}
            // Own turn: all previous roles have approved + stage has started
            canAct={i === myIdx && i <= (turnIdx === -1 ? rows.length : turnIdx) && stage.status !== "pending"}
            blockedBy={i === myIdx && i > turnIdx && turnIdx !== -1 ? rows[turnIdx].role : null}
            expanded={open === r.role}
            toggle={() => setOpen(open === r.role ? null : r.role)}
            state={state}
            update={update}
            project={project}
            stageIndex={stageIndex}
            openCount={stageIssues.open}
          />
        ))}
      </ul>

      {/* Status updates + raised issues (log) */}
      {(updates.length > 0 || issues.length > 0) && (
        <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          {updates.length > 0 && (
            <div className="rounded-lg bg-surface/70 p-2.5">
              <p className="mb-1 font-medium">Status updates</p>
              {updates.slice().reverse().map((u, i) => (
                <div key={i} className="space-y-1">
                  <p className="text-muted"><span className="text-foreground">{shortRole(u.role)}</span> · {formatDate(u.date)} — {u.text}</p>
                  <ProofView proof={u.photo} />
                </div>
              ))}
            </div>
          )}
          {issues.length > 0 && (
            <div className="rounded-lg p-2.5" style={stageTint(stage.name)}>
              <p className="mb-1 font-medium text-danger">Issues raised here</p>
              {issues.slice().reverse().map((u) => (
                <div key={u.id} className="space-y-1">
                  <p className="text-muted"><span className="text-foreground">{u.id}</span> · {shortRole(u.role)} — {u.title}{u.resolved && " (resolved)"}</p>
                  <ProofView proof={u.photo} label="Issue photo" />
                  <ProofView proof={u.fixPhoto} label="Fix proof" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RoleCard({
  row, stage, mine, canAct, blockedBy, expanded, toggle, state, update, project, stageIndex, openCount,
}: {
  row: RoleRow; stage: ProjectStage; mine: boolean; canAct: boolean; blockedBy: string | null;
  expanded: boolean; toggle: () => void;
  state: ReturnType<typeof useStageReview>["state"]; update: ReturnType<typeof useStageReview>["update"];
  project: Project; stageIndex: number; openCount: number;
}) {
  const m = meta[row.status];
  const points = pointsFor(stage.name, row.role);
  const tick = ticked(stage.name, row, state);
  const openIssues = (pid: string) => state.issues.filter((i) => i.role === row.role && i.pointId === pid && !i.resolved);
  const allTicked = tick.length === points.length && !points.some((p) => openIssues(p.id).length > 0);
  const editable = canAct && row.status !== "approved";
  const approveLabel = row.role === REVIEW_CHAIN[REVIEW_CHAIN.length - 1] ? "Final approval" : "Approve";
  const canApprove = allTicked && openCount === 0;
  const canTick = mine && stage.status !== "pending"; // checklist is always clickable in its own card

  const [mode, setMode] = useState<"approve" | "reject" | "pending" | "update" | "issue" | null>(null);
  const [text, setText] = useState("");
  // One camera photo at a time: for the decision / update / issue being saved
  const [photo, setPhoto] = useState<PhotoProof | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);
  const close = () => { setMode(null); setText(""); setPhoto(null); };

  const toggleTick = (id: string) =>
    update((s) => {
      const cur = s.checks[row.role] ?? tick; // saved ticks, else the effective ones
      return { ...s, checks: { ...s.checks, [row.role]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
    });

  // Issue on a checklist point: the point gets unticked (work pending), and the issue shows under that same point
  const [issuePoint, setIssuePoint] = useState<string | null>(null);
  const [issueText, setIssueText] = useState("");
  const raisePointIssue = (p: { id: string; text: string }) => {
    const t = issueText.trim();
    if (!t || !photo) return;
    const id = `IR-${2000 + Math.floor(Math.random() * 8000)}`;
    update((s) => ({
      ...s,
      checks: { ...s.checks, [row.role]: tick.filter((x) => x !== p.id) },
      issues: [...s.issues, { id, title: t, role: row.role, date: today(), pointId: p.id, photo }],
    }));
    saveSiteItem("issues", project.id, {
      id, projectId: project.id, projectName: project.name, title: `${p.text}: ${t}`, stage: stage.name,
      location: `${stage.name} (stage ${stageIndex + 1})`, priority: "medium", status: "open",
      assignedTo: "-", raisedBy: appConfig.currentUser.name, raisedOn: today(), photo,
    });
    setIssuePoint(null);
    setIssueText("");
    setPhoto(null);
  };
  const resolveIssue = (id: string) => {
    if (!photo) return;
    update((s) => ({ ...s, issues: s.issues.map((i) => (i.id === id ? { ...i, resolved: true, fixPhoto: photo } : i)) }));
    const saved = readSiteItems<{ id: string }>("issues", project.id, []).find((i) => i.id === id);
    if (saved) updateSiteItem("issues", project.id, { ...saved, pending: undefined, status: "resolved", resolvedOn: today(), fixPhoto: photo });
    setResolving(null);
    setPhoto(null);
  };

  const decide = (status: DecisionStatus, reason?: string) => {
    update((s) => ({ ...s, decisions: { ...s.decisions, [row.role]: { status, reason, date: realToday(), by: appConfig.currentUser.name, photo: photo ?? undefined } } }));
    close();
  };

  const submitExtra = () => {
    const t = text.trim();
    if (!photo) return;
    if (mode === "approve") return decide("approved", t || undefined);
    if (mode === "pending") return decide("pending", t || undefined);
    if (!t) return;
    if (mode === "reject") return decide("rejected", t);
    if (mode === "update") update((s) => ({ ...s, updates: [...s.updates, { role: row.role, text: t, date: realToday(), photo }] }));
    if (mode === "issue") {
      const id = `IR-${2000 + Math.floor(Math.random() * 8000)}`;
      update((s) => ({ ...s, issues: [...s.issues, { id, title: t, role: row.role, date: today(), photo }] }));
      // Should show in the site's Issues tab / Issues page as well
      saveSiteItem("issues", project.id, {
        id, projectId: project.id, projectName: project.name, title: t, stage: stage.name,
        location: `${stage.name} (stage ${stageIndex + 1})`, priority: "medium", status: "open",
        assignedTo: "-", raisedBy: appConfig.currentUser.name, raisedOn: today(), photo,
      });
    }
    close();
  };

  return (
    <li className={cn("rounded-lg bg-surface/70", mine && "ring-1 ring-primary/60")}>
      <button onClick={toggle} className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm">
        <m.icon size={16} className={cn("mt-0.5 shrink-0", m.tone.split(" ")[1])} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{row.role}{mine && <span className="ml-1.5 text-[11px] font-normal text-primary">(You)</span>}</p>
          <p className="truncate text-xs text-muted">
            {row.name}{row.date && ` · ${formatDate(row.date)}`}{points.length > 0 && ` · Checklist ${tick.length}/${points.length}`}
          </p>
          {row.reason && row.status !== "approved" && <p className="mt-0.5 text-xs text-danger">{row.status === "rejected" ? "Reason: " : "Note: "}{row.reason}</p>}
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", m.tone)}>{m.label}</span>
        <ChevronDown size={14} className={cn("mt-1 shrink-0 text-muted transition-transform", expanded && "rotate-180")} />
      </button>

      {expanded && (
        <div className="border-t border-border px-3 py-2.5">
          {row.photo && <div className="mb-2 max-w-xs"><ProofView proof={row.photo} label={`${m.label} - photo proof`} /></div>}
          {points.length > 0 && <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">Check these before approving</p>}
          <ul className="space-y-1.5">
            {points.map((p) => {
              const on = tick.includes(p.id);
              const issues = openIssues(p.id);
              return (
                <li key={p.id}>
                  <div className="flex items-start gap-2 text-sm">
                    <label className={cn("flex flex-1 items-start gap-2", canTick && !issues.length ? "cursor-pointer" : "cursor-default")}>
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={!canTick || issues.length > 0}
                        onChange={() => toggleTick(p.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                      />
                      <span className={cn(!on && "text-muted")}>{p.text}</span>
                    </label>
                    {canTick && !on && (
                      <button onClick={() => { setIssuePoint(issuePoint === p.id ? null : p.id); setIssueText(""); setPhoto(null); setResolving(null); setMode(null); }}
                        className="flex shrink-0 items-center gap-1 text-[11px] text-danger hover:underline">
                        <TriangleAlert size={12} /> Issue
                      </button>
                    )}
                  </div>
                  {issues.map((i) => (
                    <div key={i.id} className="ml-6 mt-1 rounded-md px-2 py-1 text-xs" style={stageTint(stage.name)}>
                      <div className="flex items-start justify-between gap-2">
                      <span className="text-danger"><b>{i.id}</b> · Issue raised — {i.title} <span className="text-muted">(work pending)</span></span>
                      {canTick && <button onClick={() => { setResolving(resolving === i.id ? null : i.id); setPhoto(null); setIssuePoint(null); setMode(null); }} className="shrink-0 text-primary hover:underline">Resolve</button>}
                      </div>
                      {resolving === i.id && (
                        <div className="mt-1.5 space-y-1.5">
                          <CameraProof label="Fix proof photo" value={photo} onChange={setPhoto} />
                          <button disabled={!photo} onClick={() => resolveIssue(i.id)} className={buttonStyles("primary", "h-7 text-xs disabled:opacity-40")}>Mark resolved</button>
                        </div>
                      )}
                    </div>
                  ))}
                  {issuePoint === p.id && (
                    <div className="ml-6 mt-1 rounded-md border border-border bg-surface p-2">
                      <textarea value={issueText} onChange={(e) => setIssueText(e.target.value)} rows={2} autoFocus placeholder="What is the issue with this point?"
                        className="w-full resize-none rounded-md border border-border bg-background p-2 text-sm outline-none focus:border-primary" />
                      <div className="mt-1.5"><CameraProof label="Issue photo" value={photo} onChange={setPhoto} /></div>
                      <div className="mt-1.5 flex justify-end gap-2">
                        <button onClick={() => { setIssuePoint(null); setIssueText(""); setPhoto(null); }} className={buttonStyles("outline", "h-7 text-xs")}>Cancel</button>
                        <button disabled={!issueText.trim() || !photo} onClick={() => raisePointIssue(p)} className={buttonStyles("primary", "h-7 text-xs disabled:opacity-40")}>Raise issue</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {mine && !editable && row.status !== "approved" && (
            <p className="mt-2 rounded-md bg-surface-muted px-2.5 py-1.5 text-xs text-muted">
              {stage.status === "pending"
                ? "This stage has not started yet. The checklist will open once it starts."
                : blockedBy ? `${blockedBy} must approve first. You can check after that.` : "It is not your turn yet."}
            </p>
          )}
          {!mine && <p className="mt-2 text-xs text-muted">{points.length > 0 ? `View only - this is the ${row.role} checklist.` : `View only - ${row.role} gives the final approval (no checklist).`}</p>}

          {mine && (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-2">
                {editable && (
                  <>
                    <button disabled={!canApprove} onClick={() => { setMode("approve"); setText(""); setPhoto(null); }} title={canApprove ? "" : openCount ? "Resolve all issues first" : "Tick all points to approve"}
                      className={buttonStyles("primary", "h-8 disabled:cursor-not-allowed disabled:opacity-40")}>
                      <Check size={14} /> {approveLabel}
                    </button>
                    <button onClick={() => { setMode("reject"); setPhoto(null); setText(points.filter((p) => !tick.includes(p.id)).map((p) => p.text).join("; ")); }}
                      className={buttonStyles("outline", "h-8 text-danger")}>
                      <CircleX size={14} /> Reject
                    </button>
                    <button onClick={() => { setMode("pending"); setText(""); setPhoto(null); }} className={buttonStyles("outline", "h-8")}>
                      <Clock size={14} /> Keep pending
                    </button>
                  </>
                )}
                <button onClick={() => { setMode("update"); setText(""); setPhoto(null); }} className={buttonStyles("outline", "h-8")}>
                  <MessageSquarePlus size={14} /> Status update
                </button>
                <button onClick={() => { setMode("issue"); setPhoto(null); setResolving(null); setIssuePoint(null); }} className={buttonStyles("outline", "h-8")}>
                  <TriangleAlert size={14} /> Raise issue
                </button>
              </div>
              {editable && !allTicked && points.length > 0 && <p className="text-[11px] text-muted">All {points.length} points must be ticked to approve.</p>}

              {mode && (
                <div className="rounded-lg border border-border bg-surface p-2.5">
                  <label className="mb-1 block text-xs font-medium">
                    {{ approve: "Approval remark (optional)", reject: "Why reject? (reason is required)", pending: "Pending note (optional)", update: "Status update", issue: "Issue title" }[mode]}
                  </label>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} autoFocus
                    className="w-full resize-none rounded-md border border-border bg-background p-2 text-sm outline-none focus:border-primary" />
                  <div className="mt-2"><CameraProof key={mode} label={mode === "issue" ? "Issue photo" : "Photo proof"} value={photo} onChange={setPhoto} /></div>
                  <div className="mt-2 flex justify-end gap-2">
                    <button onClick={close} className={buttonStyles("outline", "h-8")}>Cancel</button>
                    <button
                      disabled={!photo || (mode !== "pending" && mode !== "approve" && !text.trim())}
                      onClick={submitExtra}
                      className={buttonStyles("primary", "h-8 disabled:opacity-40")}>
                      {{ approve: approveLabel, reject: "Reject", pending: "Save pending", update: "Post update", issue: "Raise issue" }[mode]}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
