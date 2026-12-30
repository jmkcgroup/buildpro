"use client";

import { useMemo, useState } from "react";
import { Search, SearchX } from "lucide-react";
import type { AttendanceStatus, Worker } from "@/types";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { isSingleDay, type AttendanceRecord, type DateRange } from "@/lib/attendance";
import { formatDate } from "@/lib/stages";
import { WorkerProfile } from "./worker-profile";

export const attendanceMeta: Record<AttendanceStatus, { label: string; badge: string }> = {
  present: { label: "Present", badge: "bg-success/10 text-success" },
  late: { label: "Late", badge: "bg-warning/10 text-warning" },
  absent: { label: "Absent", badge: "bg-danger/10 text-danger" },
};

const PAGE = 20;
const selectClass = "h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

type Row = {
  key: string;
  worker: Worker;
  date?: string;
  status?: AttendanceStatus;
  inTime?: string;
  outTime?: string;
  wage: number;
  present: number;
  late: number;
  absent: number;
};

// Attendance (selected date range): search + contractor filter + status chips.
// 1 day => worker-wise rows. More days => Summary (worker-wise totals) or Daily log (date-wise).
// if projectOptions is given, the project filter + project name also show (global /workforce page).
export function AttendanceTable({
  workers,
  records,
  range,
  contractorNames,
  projectOptions,
}: {
  workers: Worker[];
  records: AttendanceRecord[]; // already filtered to `range`
  range: DateRange;
  contractorNames: Record<string, string>;
  projectOptions?: { id: string; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("all");
  const [contractor, setContractor] = useState("all");
  const [status, setStatus] = useState<AttendanceStatus | "all">("all");
  const [view, setView] = useState<"summary" | "daily">("summary");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);

  const single = isSingleDay(range);
  const summary = !single && view === "summary";

  const workerById = useMemo(() => Object.fromEntries(workers.map((w) => [w.id, w])), [workers]);

  const visible = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const ok = (w: Worker) =>
      (project === "all" || w.projectId === project) &&
      (contractor === "all" || w.contractorId === contractor) &&
      (!q || w.name.toLowerCase().includes(q) || w.id.toLowerCase().includes(q));

    if (summary) {
      const map = new Map<string, Row>();
      for (const r of records) {
        const worker = workerById[r.workerId];
        if (!worker || !ok(worker)) continue;
        const row = map.get(r.workerId) ?? { key: r.workerId, worker, wage: 0, present: 0, late: 0, absent: 0 };
        row.wage += r.wage;
        if (r.status === "absent") row.absent++;
        else if (r.status === "late") row.late++;
        else row.present++;
        map.set(r.workerId, row);
      }
      // a worker without any attendance is listed too
      for (const w of workers) if (!map.has(w.id) && ok(w)) map.set(w.id, { key: w.id, worker: w, wage: 0, present: 0, late: 0, absent: 0 });
      return [...map.values()];
    }

    const marked = new Set(records.map((r) => r.workerId));
    const unmarked: Row[] = single && status === "all"
      ? workers.filter((w) => !marked.has(w.id) && ok(w)).map((w) => ({ key: w.id, worker: w, wage: 0, present: 0, late: 0, absent: 0 }))
      : [];

    const rows: Row[] = records
      .filter((r) => workerById[r.workerId] && ok(workerById[r.workerId]) && (status === "all" || r.status === status))
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((r) => ({
        key: r.workerId + r.date,
        worker: workerById[r.workerId],
        date: r.date,
        status: r.status,
        inTime: r.inTime,
        outTime: r.outTime,
        wage: r.wage,
        present: 0,
        late: 0,
        absent: 0,
      }));
    return [...rows, ...unmarked];
  }, [records, workers, workerById, query, project, contractor, status, summary, single]);

  const totalWages = visible.reduce((s, r) => s + r.wage, 0);
  const projectNames = Object.fromEntries((projectOptions ?? []).map((p) => [p.id, p.name]));

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:flex-wrap lg:items-center">
        <h2 className="text-sm font-semibold lg:mr-auto">
          Worker Attendance
          <span className="ml-2 text-xs font-normal text-muted">
            {single ? formatDate(range.from) : `${formatDate(range.from)} – ${formatDate(range.to)}`}
          </span>
        </h2>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search worker…"
            className={cn(selectClass, "w-full pl-9 lg:w-48")}
          />
        </div>
        {projectOptions && (
          <select
            value={project}
            onChange={(e) => {
              setProject(e.target.value);
              setLimit(PAGE);
            }}
            className={selectClass}
            aria-label="Filter by site"
          >
            <option value="all">All sites</option>
            {projectOptions.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
        <select
          value={contractor}
          onChange={(e) => {
            setContractor(e.target.value);
            setLimit(PAGE);
          }}
          className={selectClass}
          aria-label="Filter by contractor"
        >
          <option value="all">All contractors</option>
          {Object.entries(contractorNames).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
        {!single && (
          <div className="flex gap-1">
            {(["summary", "daily"] as const).map((v) => (
              <button
                key={v}
                onClick={() => {
                  setView(v);
                  setLimit(PAGE);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  view === v ? "bg-foreground text-surface" : "bg-surface-muted text-muted hover:text-foreground",
                )}
              >
                {v === "daily" ? "Daily log" : "Summary"}
              </button>
            ))}
          </div>
        )}
        {!summary && (
          <div className="flex gap-1">
            {(["all", "present", "late", "absent"] as const).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setStatus(s);
                  setLimit(PAGE);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors",
                  status === s ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <SearchX size={26} className="text-muted" />
          <p className="mt-3 font-medium">No attendance found</p>
          <p className="text-xs text-muted">No records in this date range.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Worker</th>
                <th className="px-4 py-2.5 font-medium">Contractor</th>
                {summary ? (
                  <>
                    <th className="px-4 py-2.5 text-right font-medium">Present</th>
                    <th className="px-4 py-2.5 text-right font-medium">Late</th>
                    <th className="px-4 py-2.5 text-right font-medium">Absent</th>
                    <th className="px-4 py-2.5 text-right font-medium">Attendance</th>
                  </>
                ) : (
                  <>
                    {!single && <th className="px-4 py-2.5 font-medium">Date</th>}
                    <th className="px-4 py-2.5 font-medium">In</th>
                    <th className="px-4 py-2.5 font-medium">Out</th>
                  </>
                )}
                <th className="px-4 py-2.5 text-right font-medium">Wages</th>
                {!summary && <th className="px-4 py-2.5 font-medium">Status</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.slice(0, limit).map((r) => {
                const w = r.worker;
                const days = r.present + r.late + r.absent;
                return (
                  <tr key={r.key} onClick={() => setOpenId(w.id)} className={cn("cursor-pointer hover:bg-surface-muted", r.status === "absent" && "bg-danger/[0.03]")}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold">
                          {w.name[0]}
                        </span>
                        <div>
                          <button type="button" className="font-medium hover:underline">{w.name}</button>
                          <p className="text-xs text-muted">{w.id} · {w.skill}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-muted">
                      {contractorNames[w.contractorId]}
                      {projectOptions && <p className="text-xs">{projectNames[w.projectId]}</p>}
                    </td>
                    {summary ? (
                      <>
                        <td className="px-4 py-2.5 text-right tabular-nums text-success">{r.present}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-warning">{r.late}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-danger">{r.absent}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {days ? `${Math.round(((r.present + r.late) / days) * 100)}%` : "—"}
                        </td>
                      </>
                    ) : (
                      <>
                        {!single && <td className="px-4 py-2.5 tabular-nums text-muted">{formatDate(r.date!)}</td>}
                        <td className={cn("px-4 py-2.5 tabular-nums", r.status === "late" && "font-medium text-warning")}>{r.inTime ?? "—"}</td>
                        <td className="px-4 py-2.5 tabular-nums">{r.outTime ?? "—"}</td>
                      </>
                    )}
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.wage ? `₹${r.wage.toLocaleString("en-IN")}` : "—"}</td>
                    {!summary && (
                      <td className="px-4 py-2.5">
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", r.status ? attendanceMeta[r.status].badge : "bg-surface-muted text-muted")}>
                          {r.status ? attendanceMeta[r.status].label : "Not marked"}
                        </span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted">
        <span>
          {visible.length} {summary ? "workers" : "records"} · Total wages{" "}
          <span className="font-semibold text-foreground">₹{totalWages.toLocaleString("en-IN")}</span>
        </span>
        {visible.length > limit && (
          <button onClick={() => setLimit(limit + PAGE)} className={cn(buttonStyles("outline"), "h-8 text-xs")}>
            Show more ({visible.length - limit} remaining)
          </button>
        )}
      </div>

      {openId && workerById[openId] && (
        <WorkerProfile worker={workerById[openId]} contractorName={contractorNames[workerById[openId].contractorId]} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
