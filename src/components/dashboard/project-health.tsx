"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, Flame } from "lucide-react";
import type { Dashboard } from "@/data/dashboard";
import { Card, CardTitle } from "@/components/ui/card";

// Chart loads only in the browser; an empty ring is shown until then.
const HealthDonut = dynamic(() => import("./health-donut"), {
  ssr: false,
  loading: () => <div className="m-2 h-40 w-40 rounded-full border-[22px] border-surface-muted" />,
});

export function ProjectHealth({ data: { needsAttention, overallProgress, projectHealth } }: { data: Dashboard }) {
  const total = projectHealth.reduce((sum, s) => sum + s.value, 0);

  return (
    <Card className="flex flex-col">
      <CardTitle
        title="Site Health"
        action={<span className="text-xs text-muted">{total} active projects</span>}
      />

      <div className="flex flex-1 flex-col items-center gap-6 sm:flex-row">
        {/* Donut + center value */}
        <div className="relative h-44 w-44 shrink-0">
          <HealthDonut data={projectHealth} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-semibold tracking-tight">{overallProgress}%</span>
            <span className="text-xs text-muted">Overall</span>
          </div>
        </div>

        {/* Legend */}
        <ul className="w-full space-y-3">
          {projectHealth.map((s) => (
            <li key={s.key}>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="font-semibold">
                  {s.value}
                  <span className="ml-1 text-xs font-normal text-muted">({total ? Math.round((s.value / total) * 100) : 0}%)</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                <div className="h-full rounded-full" style={{ width: `${total ? (s.value / total) * 100 : 0}%`, background: s.color }} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Needs attention callout */}
      {needsAttention && <Link
        href={`/sites/${needsAttention.id}`}
        className="group mt-5 flex items-center gap-3 rounded-xl bg-danger/5 p-3 transition-colors hover:bg-danger/10"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
          <Flame size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">Needs attention</span>
          <span className="block truncate text-sm font-medium">
            {needsAttention.text}
          </span>
        </span>
        <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
      </Link>}
    </Card>
  );
}
