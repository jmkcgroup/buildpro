"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

// Days left until the target date: calculated from today's date in the browser.
function daysUntil(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

export function DaysLeft({ targetDate }: { targetDate?: string | null }) {
  const days = useSyncExternalStore(noop, () => (targetDate ? daysUntil(targetDate) : null), () => null);
  if (!targetDate) return <span className="text-muted">Not set</span>;
  if (days === null) return <span className="text-muted">…</span>;
  if (days < 0) return <span className="font-medium text-danger">{-days} days overdue</span>;
  return <span className={days <= 30 ? "font-medium text-warning" : undefined}>{days} days left</span>;
}
