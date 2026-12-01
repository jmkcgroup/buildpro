"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { ChevronRight, Clock, TrendingDown, TrendingUp } from "lucide-react";
import { avgResolution, issuePriority, issueStatus, weeklyIssues } from "@/data/dashboard";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const IssuesTrendChart = dynamic(() => import("./issues-trend-chart"), {
  ssr: false,
  loading: () => <div className="h-[150px] animate-pulse rounded-lg bg-surface-muted" />,
});

const statusTiles = [
  { label: "Open", value: issueStatus.open, color: "text-warning", bg: "bg-warning/10" },
  { label: "In Progress", value: issueStatus.inProgress, color: "text-info", bg: "bg-info/10" },
  { label: "Closed", value: issueStatus.closed, color: "text-success", bg: "bg-success/10" },
];

export function IssuesSummary() {
  const openTotal = issuePriority.reduce((sum, p) => sum + p.count, 0);
  const SpeedIcon = avgResolution.faster ? TrendingDown : TrendingUp;

  return (
    <Card className="lg:col-span-2">
      <CardTitle
        title="Issues & Resolution"
        action={
          <Link href="/issues" className="text-xs font-medium text-primary hover:underline">
            View all issues
          </Link>
        }
      />

      {/* Status flow: Open -> In Progress -> Closed */}
      <div className="flex items-center gap-1 sm:gap-2">
        {statusTiles.map((t, i) => (
          <div key={t.label} className="flex flex-1 items-center gap-1 sm:gap-2">
            <Link href="/issues" className={cn("flex-1 rounded-xl p-3 transition-opacity hover:opacity-80", t.bg)}>
              <p className={cn("text-2xl font-semibold tracking-tight", t.color)}>{t.value}</p>
              <p className="text-xs text-muted">{t.label}</p>
            </Link>
            {i < statusTiles.length - 1 && <ChevronRight size={16} className="shrink-0 text-muted" />}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Left: priority + avg time */}
        <div className="space-y-6">
          <div>
            <p className="mb-2 text-xs font-medium text-muted">Open issues by priority</p>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {issuePriority.map((p) => (
                <div key={p.label} style={{ width: `${(p.count / openTotal) * 100}%`, background: p.color }} />
              ))}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
              {issuePriority.map((p) => (
                <li key={p.label} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                    {p.label}
                  </span>
                  <span className="font-semibold">{p.count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Clock size={18} />
            </span>
            <div>
              <p className="text-xs text-muted">Avg. resolution time</p>
              <p className="text-lg font-semibold">{avgResolution.days} days</p>
            </div>
            <span
              className={cn(
                "ml-auto flex items-center gap-1 text-xs font-medium",
                avgResolution.faster ? "text-success" : "text-danger",
              )}
            >
              <SpeedIcon size={14} />
              {avgResolution.changeDays}d {avgResolution.faster ? "faster" : "slower"}
            </span>
          </div>
        </div>

        {/* Right: raised vs closed chart */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Raised vs closed · last 6 weeks</p>
            <div className="flex gap-3 text-[11px] text-muted">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-warning" />Raised</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-success" />Closed</span>
            </div>
          </div>
          <IssuesTrendChart data={weeklyIssues} />
        </div>
      </div>
    </Card>
  );
}
