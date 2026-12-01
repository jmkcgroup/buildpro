"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

type Point = { label: string; in: number; out: number };

// Ghante ke hisaab se gate In/Out. gate-activity.tsx isse dynamic import karta hai.
export default function GateActivityChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} barGap={2} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} interval={0} />
        <Tooltip
          cursor={{ fill: "var(--surface-muted)" }}
          content={({ payload, label }) =>
            payload?.length ? (
              <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
                <p className="mb-1 font-medium">{String(label).replace("a", " AM").replace("p", " PM")}</p>
                <p>In: {payload[0].value}</p>
                <p>Out: {payload[1]?.value}</p>
              </div>
            ) : null
          }
        />
        <Bar dataKey="in" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={12} />
        <Bar dataKey="out" fill="var(--info)" radius={[4, 4, 0, 0]} maxBarSize={12} />
      </BarChart>
    </ResponsiveContainer>
  );
}
