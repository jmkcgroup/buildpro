"use client";

import { useRef } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { DATA_AS_OF, formatDate } from "@/lib/stages";
import { earliestStart, PRESETS, resolveRange, type DateRange } from "@/lib/attendance";

// Today / Yesterday / 1 Week / 1 Month / Since Start + calendar (pick one date)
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
  const picker = useRef<HTMLInputElement>(null);
  const picked = value.preset === "custom";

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
      <div className="relative">
        <button
          type="button"
          onClick={() => picker.current?.showPicker()}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
            picked ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground",
          )}
        >
          <CalendarDays size={14} />
          {picked ? formatDate(value.from) : "Calendar"}
        </button>
        {/* invisible input: only opens the browser's calendar under the button */}
        <input
          ref={picker}
          type="date"
          aria-label="Pick a date"
          tabIndex={-1}
          min={earliestStart(projectId)}
          max={DATA_AS_OF}
          value={value.from}
          onChange={(e) => e.target.value && onChange(resolveRange("custom", projectId, { from: e.target.value, to: e.target.value }))}
          className="pointer-events-none absolute bottom-0 left-0 h-0 w-full opacity-0"
        />
      </div>
    </div>
  );
}
