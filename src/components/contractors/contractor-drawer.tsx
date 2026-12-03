"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronRight, Phone, Star, X } from "lucide-react";
import type { ContractorSummary } from "@/types";
import { contractStatusMeta } from "@/lib/health";
import { formatDate } from "@/lib/stages";
import { useDismiss } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";

export function ContractorDrawer({ contractor: c, projectNames, onClose }: { contractor: ContractorSummary; projectNames: Record<string, string>; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDismiss(panelRef, true, onClose);

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40">
      <div ref={panelRef} className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{c.name}</h2>
            <p className="text-xs text-muted">{c.trade}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-1.5 text-muted hover:bg-surface-muted">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} size={16} className={n <= Math.round(c.rating) ? "fill-amber-400 text-amber-400" : "text-border"} />
              ))}
              <b className="ml-1">{c.rating.toFixed(1)}</b>
            </span>
            <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 text-primary hover:underline">
              <Phone size={14} /> {c.phone}
            </a>
          </div>

          <dl className="grid grid-cols-3 gap-2 text-center">
            {[["Projects", c.projects.length], ["Workers today", c.workersToday], ["Open issues", c.openIssues]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-surface-muted p-3">
                <dd className="text-lg font-semibold">{v}</dd>
                <dt className="text-[11px] text-muted">{l}</dt>
              </div>
            ))}
          </dl>

          <div>
            <p className="mb-2 text-sm font-semibold">Assigned projects</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {c.projects.map((p) => (
                <li key={p.id}>
                  <Link href={`/projects/${p.id}`} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-surface-muted">
                    <span className="flex-1">{p.name}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", p.behind ? "bg-warning/10 text-warning" : "bg-success/10 text-success")}>
                      {p.behind ? "Behind schedule" : "On schedule"}
                    </span>
                    <ChevronRight size={14} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Contracts</p>
            {c.contracts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border py-5 text-center text-xs text-muted">No contracts on record</p>
            ) : (
              <ul className="space-y-2">
                {c.contracts.map((k) => (
                  <li key={k.id} className="rounded-xl border border-border p-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="font-mono text-xs text-muted">{k.id}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", contractStatusMeta[k.status].badge)}>{contractStatusMeta[k.status].label}</span>
                    </div>
                    <p className="mt-1 font-medium">{k.scope}</p>
                    <p className="text-xs text-muted">
                      {k.type} · {projectNames[k.projectId]} · ₹{k.valueLakh} L · ends {formatDate(k.endDate)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
