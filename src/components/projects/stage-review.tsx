"use client";

import { useState } from "react";
import { Check, ChevronDown, CircleCheck, CircleX, Clock, MessageSquarePlus, TriangleAlert } from "lucide-react";
import type { Project, ProjectStage } from "@/types";
import { appConfig } from "@/lib/config";
import { saveSiteItem } from "@/lib/site-store";
import { DATA_AS_OF, formatDate } from "@/lib/stages";
import {
  pointsFor, roleRows, shortRole, ticked, useStageReview,
  type DecisionStatus, type RoleRow,
} from "@/lib/stage-review";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";

const meta: Record<DecisionStatus, { label: string; tone: string; icon: typeof Check }> = {
  approved: { label: "Approved", tone: "bg-success/10 text-success", icon: CircleCheck },
  rejected: { label: "Rejected", tone: "bg-danger/10 text-danger", icon: CircleX },
  pending: { label: "Pending", tone: "bg-surface-muted text-muted", icon: Clock },
};

const today = () => DATA_AS_OF;

// Stage approval + checklist panel. Reverse flow: Labour -> Contractor -> Supervisor -> Jr -> Sr -> Asst PM -> PM -> Super Admin.
// The logged-in role (appConfig.reviewRole) can tick / approve / reject its checklist only on its own turn (when the previous role has approved).
export function StageReview({ project, stage, stageIndex }: { project: Project; stage: ProjectStage; stageIndex: number }) {
  const { state, update } = useStageReview(project.id, stage.name);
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

  return (
    <div className="border-t px-4 py-3" style={{ borderColor: `${stage.color}33` }}>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="text-muted">Approvals · {count("approved")} of {visible.length} approved</span>
        <span className="font-medium text-success">{count("approved")} approved</span>
        <span className="font-medium text-danger">{count("rejected")} rejected</span>
        <span className="font-medium text-muted">{count("pending")} pending</span>
      </div>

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
                <p key={i} className="text-muted"><span className="text-foreground">{shortRole(u.role)}</span> · {formatDate(u.date)} — {u.text}</p>
              ))}
            </div>
          )}
          {issues.length > 0 && (
            <div className="rounded-lg bg-danger/5 p-2.5">
              <p className="mb-1 font-medium text-danger">Issues raised here</p>
              {issues.slice().reverse().map((u) => (
                <p key={u.id} className="text-muted"><span className="text-foreground">{u.id}</span> · {shortRole(u.role)} — {u.title}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RoleCard({
  row, stage, mine, canAct, blockedBy, expanded, toggle, state, update, project, stageIndex,
}: {
  row: RoleRow; stage: ProjectStage; mine: boolean; canAct: boolean; blockedBy: string | null;
  expanded: boolean; toggle: () => void;
  state: ReturnType<typeof useStageReview>["state"]; update: ReturnType<typeof useStageReview>["update"];
  project: Project; stageIndex: number;
}) {
  const m = meta[row.status];
  const points = pointsFor(stage.name, row.role);
  const tick = ticked(stage.name, row, state);
  const openIssues = (pid: string) => state.issues.filter((i) => i.role === row.role && i.pointId === pid && !i.resolved);
  const allTicked = tick.length === points.length && !points.some((p) => openIssues(p.id).length > 0);
  const editable = canAct && row.status !== "approved";
  const canTick = mine && stage.status !== "pending"; // checklist is always clickable in its own card

  const [mode, setMode] = useState<"reject" | "pending" | "update" | "issue" | null>(null);
  const [text, setText] = useState("");
  const close = () => { setMode(null); setText(""); };

  const toggleTick = (id: string) =>
    update((s) => {
      const cur = tick; // effective ticks (includes all ticks of approved roles)
      return { ...s, checks: { ...s.checks, [row.role]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
    });

  // Issue on a checklist point: the point gets unticked (work pending), and the issue shows under that same point
  const [issuePoint, setIssuePoint] = useState<string | null>(null);
  const [issueText, setIssueText] = useState("");
  const raisePointIssue = (p: { id: string; text: string }) => {
    const t = issueText.trim();
    if (!t) return;
    const id = `IR-${2000 + Math.floor(Math.random() * 8000)}`;
    update((s) => ({
      ...s,
      checks: { ...s.checks, [row.role]: tick.filter((x) => x !== p.id) },
      issues: [...s.issues, { id, title: t, role: row.role, date: today(), pointId: p.id }],
    }));
    saveSiteItem("issues", project.id, {
      id, projectId: project.id, projectName: project.name, title: `${p.text}: ${t}`, stage: stage.name,
      location: `${stage.name} (stage ${stageIndex + 1})`, priority: "medium", status: "open",
      assignedTo: "-", raisedBy: appConfig.currentUser.name, raisedOn: today(),
    });
    setIssuePoint(null);
    setIssueText("");
  };
  const resolveIssue = (id: string) => update((s) => ({ ...s, issues: s.issues.map((i) => (i.id === id ? { ...i, resolved: true } : i)) }));

  const decide = (status: DecisionStatus, reason?: string) => {
    update((s) => ({ ...s, decisions: { ...s.decisions, [row.role]: { status, reason, date: today(), by: appConfig.currentUser.name } } }));
    close();
  };

  const submitExtra = () => {
    const t = text.trim();
    if (!t) return;
    if (mode === "reject") return decide("rejected", t);
    if (mode === "pending") return decide("pending", t);
    if (mode === "update") update((s) => ({ ...s, updates: [...s.updates, { role: row.role, text: t, date: today() }] }));
    if (mode === "issue") {
      const id = `IR-${2000 + Math.floor(Math.random() * 8000)}`;
      update((s) => ({ ...s, issues: [...s.issues, { id, title: t, role: row.role, date: today() }] }));
      // Should show in the site's Issues tab / Issues page as well
      saveSiteItem("issues", project.id, {
        id, projectId: project.id, projectName: project.name, title: t, stage: stage.name,
        location: `${stage.name} (stage ${stageIndex + 1})`, priority: "medium", status: "open",
        assignedTo: "-", raisedBy: appConfig.currentUser.name, raisedOn: today(),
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
                      <button onClick={() => { setIssuePoint(issuePoint === p.id ? null : p.id); setIssueText(""); }}
                        className="flex shrink-0 items-center gap-1 text-[11px] text-danger hover:underline">
                        <TriangleAlert size={12} /> Issue
                      </button>
                    )}
                  </div>
                  {issues.map((i) => (
                    <div key={i.id} className="ml-6 mt-1 flex items-start justify-between gap-2 rounded-md bg-danger/5 px-2 py-1 text-xs">
                      <span className="text-danger"><b>{i.id}</b> · Issue raised — {i.title} <span className="text-muted">(work pending)</span></span>
                      {canTick && <button onClick={() => resolveIssue(i.id)} className="shrink-0 text-primary hover:underline">Resolve</button>}
                    </div>
                  ))}
                  {issuePoint === p.id && (
                    <div className="ml-6 mt-1 rounded-md border border-border bg-surface p-2">
                      <textarea value={issueText} onChange={(e) => setIssueText(e.target.value)} rows={2} autoFocus placeholder="What is the issue with this point?"
                        className="w-full resize-none rounded-md border border-border bg-background p-2 text-sm outline-none focus:border-primary" />
                      <div className="mt-1.5 flex justify-end gap-2">
                        <button onClick={() => { setIssuePoint(null); setIssueText(""); }} className={buttonStyles("outline", "h-7 text-xs")}>Cancel</button>
                        <button disabled={!issueText.trim()} onClick={() => raisePointIssue(p)} className={buttonStyles("primary", "h-7 text-xs disabled:opacity-40")}>Raise issue</button>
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
                    <button disabled={!allTicked} onClick={() => decide("approved")} title={allTicked ? "" : "Tick all points to approve"}
                      className={buttonStyles("primary", "h-8 disabled:cursor-not-allowed disabled:opacity-40")}>
                      <Check size={14} /> Approve
                    </button>
                    <button onClick={() => { setMode("reject"); setText(points.filter((p) => !tick.includes(p.id)).map((p) => p.text).join("; ")); }}
                      className={buttonStyles("outline", "h-8 text-danger")}>
                      <CircleX size={14} /> Reject
                    </button>
                    <button onClick={() => setMode("pending")} className={buttonStyles("outline", "h-8")}>
                      <Clock size={14} /> Keep pending
                    </button>
                  </>
                )}
                <button onClick={() => setMode("update")} className={buttonStyles("outline", "h-8")}>
                  <MessageSquarePlus size={14} /> Status update
                </button>
                <button onClick={() => setMode("issue")} className={buttonStyles("outline", "h-8")}>
                  <TriangleAlert size={14} /> Raise issue
                </button>
              </div>
              {editable && !allTicked && points.length > 0 && <p className="text-[11px] text-muted">All {points.length} points must be ticked to approve.</p>}

              {mode && (
                <div className="rounded-lg border border-border bg-surface p-2.5">
                  <label className="mb-1 block text-xs font-medium">
                    {{ reject: "Why reject? (reason is required)", pending: "Pending note (optional)", update: "Status update", issue: "Issue title" }[mode]}
                  </label>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} autoFocus
                    className="w-full resize-none rounded-md border border-border bg-background p-2 text-sm outline-none focus:border-primary" />
                  <div className="mt-2 flex justify-end gap-2">
                    <button onClick={close} className={buttonStyles("outline", "h-8")}>Cancel</button>
                    <button
                      disabled={mode !== "pending" && !text.trim()}
                      onClick={mode === "pending" ? () => decide("pending", text.trim() || undefined) : submitExtra}
                      className={buttonStyles("primary", "h-8 disabled:opacity-40")}>
                      {{ reject: "Reject", pending: "Save pending", update: "Post update", issue: "Raise issue" }[mode]}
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
