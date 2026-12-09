"use client";

import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { DATA_AS_OF } from "@/lib/stages";
import { PRESETS, resolveRange, type DateRange } from "@/lib/attendance";

// Today / Yesterday / 1 Week / 1 Month / Since Start + calendar (custom from–to)
export function DateRangeFilter({
  value,
  onChange,
  projectId,
  className,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
  projectId?: string;
  className?: string;
}) {
  const dateInput = "h-8 rounded-lg border border-border bg-surface px-2 text-xs outline-none focus:border-primary";
  const set = (patch: Partial<{ from: string; to: string }>) =>
    onChange(resolveRange("custom", projectId, { from: value.from, to: value.to, ...patch }));

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => onChange(resolveRange(p.id, projectId))}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              value.preset === p.id ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-full px-2 py-0.5",
          value.preset === "custom" ? "bg-primary/10 ring-1 ring-primary" : "bg-surface-muted",
        )}
      >
        <CalendarDays size={14} className="text-muted" />
        <input type="date" aria-label="From date" max={DATA_AS_OF} value={value.from} onChange={(e) => e.target.value && set({ from: e.target.value })} className={dateInput} />
        <span className="text-xs text-muted">to</span>
        <input type="date" aria-label="To date" max={DATA_AS_OF} value={value.to} onChange={(e) => e.target.value && set({ to: e.target.value })} className={dateInput} />
      </div>
    </div>
  );
}
