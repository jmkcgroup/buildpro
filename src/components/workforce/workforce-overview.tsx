"use client";

import { useMemo, useState } from "react";
import { Clock, HardHat, UserRoundX, UserX } from "lucide-react";
import type { ReplacementRequest, Worker } from "@/types";
import { formatDate } from "@/lib/stages";
import { buildAttendance, inRange, isSingleDay, rangeLabel, resolveRange, summarize } from "@/lib/attendance";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { AttendanceTable } from "./attendance-table";
import { DateRangeFilter } from "./date-range-filter";

type Props = {
  workers: Worker[];
  replacements: ReplacementRequest[];
  projects: { id: string; name: string }[];
  contractorNames: Record<string, string>;
};

export function WorkforceOverview({ workers, replacements: replacementRequests, projects, contractorNames }: Props) {
  const [range, setRange] = useState(() => resolveRange("today"));
  const all = useMemo(() => buildAttendance(workers), [workers]);
  const records = useMemo(() => inRange(all, range), [all, range]);
  const s = summarize(records);
  const single = isSingleDay(range);
  const label = rangeLabel(range);
  const projectName = Object.fromEntries(projects.map((p) => [p.id, p.name]));

  const tiles = [
    {
      label: single ? `Present · ${label}` : `Present man-days · ${label}`,
      value: s.present,
      sub: single ? `of ${workers.length} assigned` : `avg ${s.avgPerDay}/day over ${s.days} days`,
      icon: HardHat, tone: "bg-success/10 text-success",
    },
    { label: single ? "Came late" : "Late arrivals", value: s.late, sub: "after 9:15 AM", icon: Clock, tone: "bg-warning/10 text-warning" },
    { label: single ? "Absent" : "Absent man-days", value: s.absent, sub: `${100 - s.pct}% of workforce`, icon: UserX, tone: "bg-danger/10 text-danger" },
    { label: "Replacements", value: replacementRequests.length, sub: "requests open", icon: UserRoundX, tone: "bg-primary/10 text-primary" },
  ];

  // Project-wise attendance % (lowest on top)
  const byProject = projects
    .map((p) => {
      const sm = summarize(records.filter((r) => r.projectId === p.id));
      // one day: every worker of the site counts, with or without attendance
      const total = single ? workers.filter((w) => w.projectId === p.id).length : sm.total;
      return { id: p.id, name: p.name, here: sm.present, total, pct: total ? Math.round((sm.present / total) * 100) : 0 };
    })
    .sort((a, b) => a.pct - b.pct);

  return (
    <div className="space-y-6">
      <DateRangeFilter value={range} onChange={setRange} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}>
              <t.icon size={16} />
            </span>
            <p className="mt-3 text-2xl font-semibold tabular-nums">{t.value.toLocaleString("en-IN")}</p>
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-0.5 text-[11px] text-muted">{t.sub}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardTitle title={`Attendance by site · ${label}`} />
        <ul className="space-y-3">
          {byProject.map((r) => (
            <li key={r.id} className="text-sm">
              <div className="flex justify-between">
                <span className="truncate">{r.name}</span>
                <span className="text-xs tabular-nums text-muted">{r.here}/{r.total} · {r.pct}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                <div className={cn("h-full rounded-full", r.pct < 90 ? "bg-warning" : "bg-success")} style={{ width: `${r.pct}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <AttendanceTable
          workers={workers}
          records={records}
          range={range}
          contractorNames={contractorNames}
          projectOptions={projects.map((p) => ({ id: p.id, name: p.name }))}
        />

        <Card className="self-start">
          <CardTitle title="Replacement Requests" action={<span className="text-xs text-muted">{replacementRequests.length} open</span>} />
          <ul className="max-h-[560px] space-y-3 overflow-y-auto">
            {replacementRequests.map((r) => (
              <li key={r.id} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                  <UserRoundX size={14} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{r.workerName}</p>
                  <p className="truncate text-xs text-muted">{r.reason} · {contractorNames[r.contractorId]}</p>
                  <p className="text-[11px] text-muted">{projectName[r.projectId]} · {formatDate(r.raisedOn)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
