"use client";

import { useMemo, useState } from "react";
import { DoorOpen, HardHat, Star, UserRoundX, UserX } from "lucide-react";
import type { Assignment, Project, ReplacementRequest, Worker } from "@/types";
import { useContractorLookup } from "@/lib/masters";
import { gateActivity, } from "@/data/workforce";
import { formatDate } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { useEditMode, useSiteItems } from "@/lib/site-store";
import { AddButton, EditList } from "@/components/projects/add-menu";
import { GateActivity } from "./gate-activity";
import { AttendanceTable } from "./attendance-table";
import { DateRangeFilter } from "./date-range-filter";
import { buildAttendance, inRange, isSingleDay, rangeLabel, resolveRange, summarize } from "@/lib/attendance";

export function ProjectWorkforce({ project, saved, assignments: assigned, replacements }: { project: Project; saved: Worker[]; assignments: Assignment[]; replacements: ReplacementRequest[] }) {
  const workers = useSiteItems<Worker>("workforce", project.id, saved);
  const editMode = useEditMode();
  // the site's own contractor list, the same one the Contractors tab shows
  const linked = useSiteItems<{ id: string; behindSchedule?: boolean }>("contractors", project.id, []);
  const assignments = [...assigned, ...linked.filter((c) => !assigned.some((a) => a.contractorId === c.id)).map((c) => ({ projectId: project.id, contractorId: c.id, behindSchedule: !!c.behindSchedule }))];

  const [range, setRange] = useState(() => resolveRange("today", project.id));
  const all = useMemo(() => buildAttendance(workers), [workers]);
  const records = useMemo(() => inRange(all, range), [all, range]);
  const s = summarize(records);
  const single = isSingleDay(range);
  const isToday = range.preset === "today";
  const label = rangeLabel(range);
  const gate = workers.filter((w) => w.inTime).length;
  const getContractor = useContractorLookup();
  const contractorNames = Object.fromEntries(workers.map((w) => [w.contractorId, getContractor(w.contractorId).name]));

  const tiles = [
    {
      label: single ? `Present · ${label}` : `Present man-days · ${label}`,
      value: s.present,
      sub: single ? `${s.late} came late` : `avg ${s.avgPerDay}/day · ${s.late} late`,
      icon: HardHat, tone: "bg-success/10 text-success",
    },
    { label: single ? "Absent" : "Absent man-days", value: s.absent, sub: single ? `of ${workers.length} assigned` : `${100 - s.pct}% of man-days`, icon: UserX, tone: "bg-danger/10 text-danger" },
    isToday
      ? { label: "Gate entries", value: gate, sub: `${gate - s.present} visitors / vehicles`, icon: DoorOpen, tone: "bg-info/10 text-info" }
      : { label: "Worker gate entries", value: records.filter((r) => r.inTime).length, sub: label, icon: DoorOpen, tone: "bg-info/10 text-info" },
    { label: "Replacements needed", value: replacements.length, sub: "requests open", icon: UserRoundX, tone: "bg-warning/10 text-warning" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter value={range} onChange={setRange} projectId={project.id} />
        <AddButton project={project} kind="workforce" />
      </div>
      {editMode && (
        <EditList project={project} kind="workforce" items={workers} label={(w) => `${w.name} · ${w.skill} · ${contractorNames[w.contractorId]}`} />
      )}

      {/* Tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}>
              <t.icon size={16} />
            </span>
            <p className="mt-3 text-2xl font-semibold">{t.value}</p>
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-0.5 text-[11px] text-muted">{t.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <GateActivity data={gateActivity(records)} title={`Gate Activity · ${label}`} className="lg:col-span-2" />

        {/* Replacement requests */}
        <Card>
          <CardTitle title="Replacement Requests" />
          {replacements.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No open requests 🎉</p>
          ) : (
            <ul className="space-y-3">
              {replacements.map((r) => (
                <li key={r.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                    <UserRoundX size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{r.workerName}</p>
                    <p className="truncate text-xs text-muted">
                      {r.reason} · {getContractor(r.contractorId).name}
                    </p>
                    <p className="text-[11px] text-muted">{formatDate(r.raisedOn)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Contractors */}
      <Card className="p-0">
        <div className="px-5 pt-5">
          <CardTitle title="Contractors on this Site" action={<span className="text-xs text-muted">{assignments.length} contractors</span>} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-y border-border bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Contractor</th>
                <th className="px-5 py-2.5 font-medium">Workers · {label}</th>
                <th className="px-5 py-2.5 text-right font-medium">Wages · {label}</th>
                <th className="px-5 py-2.5 font-medium">Rating</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {assignments.map((a) => {
                const c = getContractor(a.contractorId);
                const cs = summarize(records.filter((r) => r.contractorId === a.contractorId));
                const crew = { length: single ? workers.filter((w) => w.contractorId === a.contractorId).length : cs.total };
                const here = cs.present;
                const wages = cs.wages;
                return (
                  <tr key={a.contractorId}>
                    <td className="px-5 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted">{c.trade}</p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted">
                          <div className="h-full rounded-full bg-success" style={{ width: `${(here / Math.max(crew.length, 1)) * 100}%` }} />
                        </div>
                        <span className="text-xs font-medium tabular-nums">{here}/{crew.length}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">₹{wages.toLocaleString("en-IN")}</td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-1 text-xs">
                        <Star size={13} className="fill-warning text-warning" /> {c.rating.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          a.behindSchedule ? "bg-danger/10 text-danger" : "bg-success/10 text-success",
                        )}
                      >
                        {a.behindSchedule ? "Behind schedule" : "On schedule"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <AttendanceTable workers={workers} records={records} range={range} contractorNames={contractorNames} />
    </div>
  );
}
