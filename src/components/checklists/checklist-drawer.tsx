"use client";

import { useRef, useState } from "react";
import { Camera, Check, CircleCheck, CircleX, MapPin, MessageSquareText, ShieldCheck, ClipboardCheck, X } from "lucide-react";
import type { Checklist } from "@/types";
import { checklistStatusMeta } from "@/lib/health";
import { formatDate } from "@/lib/stages";
import { useDialog } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";

export function ChecklistDrawer({ checklist: c, onClose }: { checklist: Checklist; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useDialog(panelRef, onClose);

  const status = checklistStatusMeta[c.status];
  const TypeIcon = c.type === "safety" ? ShieldCheck : ClipboardCheck;
  const passed = c.items.filter((i) => i.result === "ok").length;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40">
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="checklist-drawer-title" tabIndex={-1} className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl outline-none">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <span className="font-mono text-sm text-muted">#{c.id}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", status.badge)}>{status.label}</span>
          <button onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-1.5 text-muted hover:bg-surface-muted">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
              <TypeIcon size={14} /> {c.type} checklist · {c.stage}
            </p>
            <h2 id="checklist-drawer-title" className="mt-1 text-lg font-semibold">{c.title}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted">
              <MapPin size={14} /> {c.projectName} · {c.location}
            </p>
            <p className="mt-1 text-xs text-muted">
              Submitted by {c.submittedBy} · {formatDate(c.submittedOn)}
            </p>
          </div>

          {/* Items */}
          <div>
            <p className="mb-2 text-sm font-semibold">
              Items <span className="font-normal text-muted">· {passed}/{c.items.length} passed</span>
            </p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {c.items.map((item) => (
                <li key={item.text} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md",
                      item.result === "ok" && "bg-success text-white",
                      item.result === "not-ok" && "bg-danger text-white",
                      item.result === "pending" && "border border-border",
                    )}
                  >
                    {item.result === "ok" && <Check size={12} strokeWidth={3} />}
                    {item.result === "not-ok" && <X size={12} strokeWidth={3} />}
                  </span>
                  <span className={cn("flex-1", item.result === "pending" && "text-muted")}>{item.text}</span>
                  {item.result === "not-ok" && <span className="text-xs font-medium text-danger">Failed</span>}
                </li>
              ))}
            </ul>
          </div>

          {c.remarks && (
            <div className="flex gap-2 rounded-xl bg-danger/5 p-3 text-sm">
              <MessageSquareText size={16} className="mt-0.5 shrink-0 text-danger" />
              <p>{c.remarks}</p>
            </div>
          )}

          <div className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-muted text-muted">
            <Camera size={22} />
            <span className="text-xs">Inspection photos (available after backend)</span>
          </div>
        </div>

        {c.status === "pending" && (
          <div className="border-t border-border p-4">
            {notice && <p className="mb-3 rounded-lg bg-info/10 px-3 py-2 text-xs text-info">{notice}</p>}
            <div className="flex gap-2">
              <button onClick={() => setNotice("Demo only: rejection will be saved once the backend is connected.")} className={cn(buttonStyles("outline"), "flex-1 text-danger")}>
                <CircleX size={16} /> Reject
              </button>
              <button onClick={() => setNotice("Demo only: approval will be saved once the backend is connected.")} className={cn(buttonStyles("primary"), "flex-1")}>
                <CircleCheck size={16} /> Approve
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
