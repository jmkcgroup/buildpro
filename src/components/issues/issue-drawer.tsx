"use client";

import { useRef, useState } from "react";
import { Check, MapPin, X } from "lucide-react";
import type { Issue } from "@/types";
import { getIssueTimeline } from "@/lib/issue-timeline";
import { issueBucket, issueStatusMeta, priorityMeta } from "@/lib/health";
import { DATA_AS_OF, formatDate, stageTint } from "@/lib/stages";
import { useDialog } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";
import { ShareIssue } from "@/components/share-issue";
import { updateSiteItem } from "@/lib/site-store";
import { CameraProof, ProofView, type PhotoProof } from "@/components/camera-proof";
import { buttonStyles } from "@/components/ui/button";
import { appConfig } from "@/lib/config";

// Status options by the current status of the issue
const ACTIVE = [
  { key: "resolved", label: "Resolved", photo: true, remark: false },
  { key: "pending", label: "Pending - not resolved yet", photo: false, remark: true },
  { key: "in-progress", label: "In progress", photo: false, remark: false },
];
const REOPEN = { key: "reopen", label: "Reopen - problem is back", photo: false, remark: true };
const OPTIONS = {
  open: ACTIVE,
  "in-progress": ACTIVE,
  resolved: [{ key: "closed", label: "Final approval - close issue", photo: true, remark: false }, REOPEN],
  closed: [REOPEN],
};

// Issue detail panel that opens from the right side.
export function IssueDrawer({ issue: initial, onClose }: { issue: Issue; onClose: () => void }) {
  const [issue, setIssue] = useState(initial);
  const [proof, setProof] = useState<PhotoProof | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState("");
  const [remark, setRemark] = useState("");
  useDialog(panelRef, onClose);

  const options = OPTIONS[issue.status];
  const picked = options.find((o) => o.key === choice) ?? options[0];
  const ready = (!picked.photo || !!proof) && (!picked.remark || !!remark.trim());

  function save() {
    if (!ready) return;
    const note = remark.trim();
    const by = appConfig.currentUser.name;
    const next: Issue = { ...issue, pending: undefined, log: [...(issue.log ?? []), { text: note ? `${picked.label}: ${note}` : picked.label, by, on: DATA_AS_OF, photo: proof ?? undefined }] };
    if (picked.key === "resolved") Object.assign(next, { status: "resolved", resolvedOn: DATA_AS_OF, fixPhoto: proof });
    if (picked.key === "pending") next.pending = note;
    if (picked.key === "in-progress") next.status = "in-progress";
    if (picked.key === "closed") Object.assign(next, { status: "closed", closedOn: DATA_AS_OF, closedBy: by });
    if (picked.key === "reopen") Object.assign(next, { status: "open", resolvedOn: undefined, closedOn: undefined, closedBy: undefined, fixPhoto: undefined });
    updateSiteItem("issues", issue.projectId, next);
    setIssue(next);
    setProof(null);
    setRemark("");
    setChoice("");
  }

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

          <div className="space-y-2 rounded-xl border border-border p-3">
            <label className="block text-xs font-semibold">Update status
              <select value={picked.key} onChange={(e) => setChoice(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2 text-sm font-normal">
                {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
            </label>
            <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={2} aria-label="Remark" placeholder={picked.remark ? "Reason (required)" : "Remark"} className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary" />
            <CameraProof label={picked.photo ? "Photo proof (required)" : "Photo proof (optional)"} value={proof} onChange={setProof} />
          </div>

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

        <div className="border-t border-border p-4">
          <button onClick={save} disabled={!ready} className={cn(buttonStyles("primary"), "w-full justify-center disabled:opacity-50")}>Save status</button>
        </div>
      </div>
    </div>
  );
}
