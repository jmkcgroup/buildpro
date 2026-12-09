"use client";

import { useRef, useState } from "react";
import { Camera, Check, CircleCheck, MapPin, MessageSquarePlus, X } from "lucide-react";
import type { Issue } from "@/types";
import { getIssueTimeline } from "@/lib/issue-timeline";
import { issueStatusMeta, priorityMeta } from "@/lib/health";
import { formatDate } from "@/lib/stages";
import { useDialog } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";

// Right side se khulne wala issue detail panel.
export function IssueDrawer({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useDialog(panelRef, onClose);

  const status = issueStatusMeta[issue.status];
  const priority = priorityMeta[issue.priority];
  const steps = getIssueTimeline(issue);
  const doneSteps = steps.filter((x) => x.done).length;
  const canResolve = issue.status === "open" || issue.status === "in-progress";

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
          <div>
            <h2 id="issue-drawer-title" className="text-lg font-semibold">{issue.title}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted">
              <MapPin size={14} /> {issue.location}
            </p>
          </div>

          {/* Photo placeholder */}
          <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-muted text-muted">
            <Camera size={24} />
            <span className="text-xs">Site photo (available after backend)</span>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Workflow timeline */}
          <div>
            <div className="mb-3">
              <div className="flex items-center justify-between text-sm"><p className="font-semibold">Progress</p><p className="text-xs text-muted">{doneSteps} of {steps.length} steps · {Math.round((doneSteps / steps.length) * 100)}% done</p></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"><div className="h-full bg-success transition-all" style={{ width: `${(doneSteps / steps.length) * 100}%` }} /></div>
              <p className="mt-1.5 text-xs text-muted">{issue.status === "closed" ? "Issue solved & verified." : issue.status === "resolved" ? "Contractor ne fix kar diya — verification baaki hai." : issue.status === "in-progress" ? "Contractor kaam kar raha hai." : "Abhi kaam shuru nahi hua."}</p>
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

        {/* Footer actions (demo) */}
        <div className="border-t border-border p-4">
          {notice && <p className="mb-3 rounded-lg bg-info/10 px-3 py-2 text-xs text-info">{notice}</p>}
          <div className="flex gap-2">
            <button onClick={() => setNotice("Demo only: updates will be saved once the backend is connected.")} className={cn(buttonStyles("outline"), "flex-1")}>
              <MessageSquarePlus size={16} /> Add update
            </button>
            {canResolve && (
              <button onClick={() => setNotice("Demo only: status changes will be saved once the backend is connected.")} className={cn(buttonStyles("primary"), "flex-1")}>
                <CircleCheck size={16} /> Mark as resolved
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
