"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, CircleCheck, CircleX, Clock } from "lucide-react";
import type { Issue, Project, ProjectStage } from "@/types";
import { getIssuesByProject } from "@/data/issues";
import { appConfig } from "@/lib/config";
import { ProofView } from "@/components/camera-proof";
import { useSiteItems } from "@/lib/site-store";
import { formatDate, stageTint } from "@/lib/stages";
import {
  pointsFor, roleRows, shortRole, ticked, useStageReview,
  type DecisionStatus, type RoleRow,
} from "@/lib/stage-review";
import { cn } from "@/lib/utils";

const meta: Record<DecisionStatus, { label: string; tone: string; icon: typeof Check }> = {
  approved: { label: "Approved", tone: "bg-success/10 text-success", icon: CircleCheck },
  rejected: { label: "Rejected", tone: "bg-danger/10 text-danger", icon: CircleX },
  pending: { label: "Pending", tone: "bg-surface-muted text-muted", icon: Clock },
};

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

// Stage approval + checklist panel, view only for Super Admin. Reverse flow: Labour -> Contractor -> Supervisor -> Jr -> Sr -> Asst PM -> PM -> Super Admin.
export function StageReview({ project, stage }: { project: Project; stage: ProjectStage }) {
  const { state } = useStageReview(project.id, stage.name, project.name);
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
            expanded={open === r.role}
            toggle={() => setOpen(open === r.role ? null : r.role)}
            state={state}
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
  row, stage, mine, expanded, toggle, state,
}: {
  row: RoleRow; stage: ProjectStage; mine: boolean; expanded: boolean; toggle: () => void;
  state: ReturnType<typeof useStageReview>["state"];
}) {
  const m = meta[row.status];
  const points = pointsFor(stage.name, row.role);
  const tick = ticked(stage.name, row, state);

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
              return (
                <li key={p.id}>
                  <div className="flex items-start gap-2 text-sm">
                    <input type="checkbox" checked={on} disabled readOnly className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]" />
                    <span className={cn(!on && "text-muted")}>{p.text}</span>
                  </div>
                  {state.issues.filter((i) => i.role === row.role && i.pointId === p.id && !i.resolved).map((i) => (
                    <div key={i.id} className="ml-6 mt-1 rounded-md px-2 py-1 text-xs" style={stageTint(stage.name)}>
                      <span className="text-danger"><b>{i.id}</b> · Issue raised — {i.title} <span className="text-muted">(work pending)</span></span>
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted">View only</p>
        </div>
      )}
    </li>
  );
}
