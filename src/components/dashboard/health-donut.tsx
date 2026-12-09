"use client";

import { Pie, PieChart, Tooltip } from "recharts";
import type { HealthSlice } from "@/types";

// Recharts runs only in the browser (project-health.tsx dynamically imports this).
export default function HealthDonut({ data }: { data: HealthSlice[] }) {
  return (
    <PieChart width={176} height={176}>
      <Pie
        data={data.map((s) => ({ ...s, fill: s.color }))}
        dataKey="value"
        nameKey="label"
        innerRadius={58}
        outerRadius={80}
        paddingAngle={3}
        cornerRadius={6}
        stroke="none"
        startAngle={90}
        endAngle={-270}
      />
      <Tooltip
        content={({ payload }) =>
          payload?.[0] ? (
            <div className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs shadow-lg">
              <span className="font-medium">{payload[0].name}</span>: {payload[0].value} projects
            </div>
          ) : null
        }
      />
    </PieChart>
  );
}
