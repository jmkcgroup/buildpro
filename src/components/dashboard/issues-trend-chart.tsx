"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { WeeklyIssues } from "@/types";

// Raised vs Closed (pichhle 6 hafte). issues-summary.tsx isse dynamic import karta hai.
export default function IssuesTrendChart({ data }: { data: WeeklyIssues[] }) {
  return (
    <ResponsiveContainer width="100%" height={150}>
      <BarChart data={data} barGap={3} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
        <Tooltip
          cursor={{ fill: "var(--surface-muted)" }}
          content={({ payload, label }) =>
            payload?.length ? (
              <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
                <p className="mb-1 font-medium">Week {String(label).slice(1)}</p>
                <p>Raised: {payload[0].value}</p>
                <p>Closed: {payload[1]?.value}</p>
              </div>
            ) : null
          }
        />
        <Bar dataKey="raised" fill="var(--warning)" radius={[4, 4, 0, 0]} maxBarSize={14} />
        <Bar dataKey="closed" fill="var(--success)" radius={[4, 4, 0, 0]} maxBarSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}
