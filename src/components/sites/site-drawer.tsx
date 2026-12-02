"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import type { Site } from "@/types";
import { healthMeta } from "@/lib/health";
import { formatDate } from "@/lib/stages";
import { useDismiss } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";

// Site detail: stats + stage timeline
export function SiteDrawer({ site, onClose }: { site: Site; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDismiss(panelRef, true, onClose);
  const h = healthMeta[site.health];

  const stats = [
    ["Site engineer", site.engineer],
    ["Workers today", site.workersToday],
    ["Open issues", site.openIssues],
    ["Area", site.area],
  ];

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40">
      <div ref={panelRef} className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{site.name}</h2>
            <p className="truncate text-xs text-muted">{site.projectName}</p>
          </div>
          <span className={cn("ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium", h.badge)}>{h.label}</span>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-muted">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div className="flex items-center gap-4">
            <ProgressRing value={site.progress} size={72} />
            <div>
              <p className="text-xs text-muted">Overall progress</p>
              <p className="text-sm">
                Currently in <b>{site.stage}</b> · {site.stageProgress}% done
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface-muted p-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-0.5 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="mb-3 text-sm font-semibold">Stage timeline</p>
            <ol>
              {site.stages.map((s, i) => (
                <li key={s.name} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < site.stages.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5 bg-border" />}
                  <span
                    className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white", s.status === "pending" && "border-2 border-dashed border-border bg-surface")}
                    style={s.status === "pending" ? undefined : { background: s.color }}
                  >
                    {s.status === "completed" && <Check size={13} strokeWidth={3} />}
                    {s.status === "in-progress" && <span className="h-2 w-2 animate-pulse rounded-full bg-white" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className={cn("text-sm font-medium", s.status === "pending" && "text-muted")}>{s.name}</p>
                      <span className="text-xs text-muted">{s.status === "completed" ? "Done" : `${s.progress}%`}</span>
                    </div>
                    <p className="text-xs text-muted">
                      {s.status === "completed" ? "Completed" : "Planned end"} · {formatDate(s.plannedEnd)}
                    </p>
                    {s.status === "in-progress" && (
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                        <div className="h-full rounded-full" style={{ width: `${s.progress}%`, background: s.color }} />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="border-t border-border p-4">
          <Link href={`/projects/${site.projectId}/stages`} className={cn(buttonStyles("primary"), "w-full")}>
            Open project stages <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
