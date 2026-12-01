"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

// Target date tak kitne din bache: browser mein aaj ki date se calculate hota hai.
function daysUntil(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

export function DaysLeft({ targetDate }: { targetDate: string }) {
  const days = useSyncExternalStore(noop, () => daysUntil(targetDate), () => null);
  if (days === null) return <span className="text-muted">…</span>;
  if (days < 0) return <span className="font-medium text-danger">{-days} days overdue</span>;
  return <span className={days <= 30 ? "font-medium text-warning" : undefined}>{days} days left</span>;
}
