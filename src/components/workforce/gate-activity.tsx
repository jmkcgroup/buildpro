"use client";

import dynamic from "next/dynamic";
import { Card, CardTitle } from "@/components/ui/card";

const GateActivityChart = dynamic(() => import("./gate-activity-chart"), {
  ssr: false,
  loading: () => <div className="h-[180px] animate-pulse rounded-lg bg-surface-muted" />,
});

type Point = { label: string; in: number; out: number };

export function GateActivity({ data, className, title = "Gate Activity Today" }: { data: Point[]; className?: string; title?: string }) {
  const peak = data.reduce((a, b) => (b.in > a.in ? b : a), data[0]);

  return (
    <Card className={className}>
      <CardTitle
        title={title}
        action={
          <div className="flex gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-primary" />In</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-info" />Out</span>
          </div>
        }
      />
      <GateActivityChart data={data} />
      <p className="mt-2 text-xs text-muted">
        Peak entry hour is <span className="font-medium text-foreground">{peak.label.replace("a", " AM").replace("p", " PM")}</span> with {peak.in} entries.
      </p>
    </Card>
  );
}
