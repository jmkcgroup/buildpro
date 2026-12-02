"use client";

import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const axis = { tickLine: false, axisLine: false, tick: { fill: "var(--muted)", fontSize: 11 } } as const;

function Tip({ title, rows }: { title: string; rows: { label: string; value: string; color: string }[] }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
          {r.label}: <span className="font-medium">{r.value}</span>
        </p>
      ))}
    </div>
  );
}

// Issue trend: raised vs closed (6 mahine)
export function IssueTrendChart({ data }: { data: { label: string; raised: number; closed: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip
          content={({ payload, label }) =>
            payload?.length ? (
              <Tip
                title={String(label)}
                rows={[
                  { label: "Raised", value: String(payload[0].value), color: "var(--warning)" },
                  { label: "Closed", value: String(payload[1]?.value), color: "var(--success)" },
                ]}
              />
            ) : null
          }
        />
        <Line type="monotone" dataKey="raised" stroke="var(--warning)" strokeWidth={2.5} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="closed" stroke="var(--success)" strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

// Cost: planned vs actual cumulative (₹ Cr)
export function CostChart({ data, over }: { data: { label: string; planned: number; actual: number | null }[]; over: boolean }) {
  const actualColor = over ? "var(--danger)" : "var(--success)";
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={actualColor} stopOpacity={0.25} />
            <stop offset="100%" stopColor={actualColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" {...axis} minTickGap={24} />
        <YAxis {...axis} tickFormatter={(v: number) => `₹${v}`} />
        <Tooltip
          content={({ payload, label }) =>
            payload?.length ? (
              <Tip
                title={String(label)}
                rows={payload
                  .filter((p) => p.value !== null && p.value !== undefined)
                  .map((p) => ({
                    label: p.dataKey === "planned" ? "Planned" : "Actual",
                    value: `₹${p.value} Cr`,
                    color: p.dataKey === "planned" ? "var(--muted)" : actualColor,
                  }))}
              />
            ) : null
          }
        />
        <Area type="monotone" dataKey="planned" stroke="var(--muted)" strokeDasharray="5 4" strokeWidth={2} fill="none" />
        <Area type="monotone" dataKey="actual" stroke={actualColor} strokeWidth={2.5} fill="url(#actualFill)" connectNulls={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
