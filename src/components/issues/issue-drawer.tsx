"use client";

import { useRef } from "react";
import { Check, MapPin, X } from "lucide-react";
import type { Issue } from "@/types";
import { getIssueTimeline } from "@/lib/issue-timeline";
import { issueBucket, issueStatusMeta, priorityMeta } from "@/lib/health";
import { formatDate, stageTint } from "@/lib/stages";
import { useDialog } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";
import { ShareIssue } from "@/components/share-issue";
import { ProofView } from "@/components/camera-proof";

// Issue detail panel that opens from the right side, view only for Super Admin.
export function IssueDrawer({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(panelRef, onClose);

  const status = issueStatusMeta[issueBucket(issue)];
  const priority = priorityMeta[issue.priority];
  const steps = getIssueTimeline(issue);
  const doneSteps = steps.filter((x) => x.done).length;

  const details = [
    ["Site", issue.projectName],
    ["Stage", issue.stage],
    ...(issue.category ? [["Category", issue.category]] : []),
    ["Assigned to", issue.assignedTo],
    ...(issue.manager ? [["Project manager", issue.manager]] : []),
    ["Raised by", issue.raisedBy],
    ["Raised on", formatDate(issue.raisedOn)],
  ];

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40">
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="issue-drawer-title" tabIndex={-1} className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl outline-none">
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <span className="font-mono text-sm text-muted">#{issue.id}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", status.badge)}>{status.label}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", priority.badge)}>{priority.label}</span>
          <button onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-1.5 text-muted hover:bg-surface-muted">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="rounded-xl p-3" style={stageTint(issue.stage)}>
            <h2 id="issue-drawer-title" className="text-lg font-semibold">{issue.title}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted">
              <MapPin size={14} /> {issue.location}
            </p>
          </div>

          {issue.photo || issue.fixPhoto ? (
            <div className="space-y-3">
              <ProofView proof={issue.photo} label="Issue photo" />
              <ProofView proof={issue.fixPhoto} label="Fix proof" />
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border bg-surface-muted p-4 text-center text-xs text-muted">No photo attached</p>
          )}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {issue.pending && <p className="rounded-xl bg-orange-500/10 px-3 py-2 text-sm"><b>Pending:</b> {issue.pending}</p>}

          {issue.log && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Status updates</p>
              {issue.log.slice().reverse().map((l, i) => (
                <div key={i} className="space-y-1 border-l-2 border-border pl-3 text-xs">
                  <p>{l.text}</p>
                  <p className="text-muted">{formatDate(l.on)} · {l.by}</p>
                  <ProofView proof={l.photo} />
                </div>
              ))}
            </div>
          )}

          <ShareIssue data={{
            id: issue.id, title: issue.title,
            fields: [["Status", status.label], ["Priority", priority.label], ["Location", issue.location], ...details.map(([k, v]): [string, string] => [k, v]), ["Resolved on", issue.resolvedOn && formatDate(issue.resolvedOn)], ["Closed on", issue.closedOn && formatDate(issue.closedOn)]],
            history: steps.filter((x) => x.done).map((x) => [x.label, x.date && formatDate(x.date), x.by].filter(Boolean).join(" - ")),
            photos: [{ label: "Issue photo", proof: issue.photo }, { label: "Fix proof", proof: issue.fixPhoto }],
          }} />

          {/* Workflow timeline */}
          <div>
            <div className="mb-3">
              <div className="flex items-center justify-between text-sm"><p className="font-semibold">Progress</p><p className="text-xs text-muted">{doneSteps} of {steps.length} steps · {Math.round((doneSteps / steps.length) * 100)}% done</p></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"><div className="h-full bg-success transition-all" style={{ width: `${(doneSteps / steps.length) * 100}%` }} /></div>
              <p className="mt-1.5 text-xs text-muted">{issue.status === "closed" ? "Issue solved & verified." : issue.status === "resolved" ? "Contractor has fixed it — verification pending." : issue.status === "in-progress" ? "Contractor is working on it." : "Work has not started yet."}</p>
            </div>
            <ol>
              {steps.map((s, i) => (
                <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < steps.length - 1 && (
                    <span className={cn("absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5", s.done && steps[i + 1].done ? "bg-success" : "bg-border")} />
                  )}
                  <span
                    className={cn(
                      "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                      s.done ? "bg-success text-white" : "border-2 border-dashed border-border bg-surface",
                    )}
                  >
                    {s.done && <Check size={13} strokeWidth={3} />}
                  </span>
                  <div className="min-w-0">
                    <p className={cn("text-sm font-medium", !s.done && "text-muted")}>{s.label}</p>
                    {s.done && (
                      <p className="text-xs text-muted">
                        {s.date && formatDate(s.date)}
                        {s.by && ` · ${s.by}`}
                        {s.note && ` · ${s.note}`}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

      </div>
    </div>
  );
}
