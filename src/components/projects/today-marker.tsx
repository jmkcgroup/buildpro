"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

function isoToMs(iso: string) {
  const [y, m, d] = (iso ?? "").split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

// Vertical "Today" line on the Gantt (from the browser's current date).
export function TodayMarker({ start, end }: { start: string; end: string }) {
  const fraction = useSyncExternalStore(
    noop,
    () => {
      const s = isoToMs(start);
      return (Date.now() - s) / (isoToMs(end) - s);
    },
    () => null,
  );
  if (fraction === null || !Number.isFinite(fraction) || fraction < 0 || fraction > 1) return null;

  return (
    <div className="pointer-events-none absolute inset-y-0 z-10" style={{ left: `${fraction * 100}%` }}>
      <div className="h-full border-l-2 border-dashed border-primary" />
      <span className="absolute -top-5 -translate-x-1/2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
        Today
      </span>
    </div>
  );
}
