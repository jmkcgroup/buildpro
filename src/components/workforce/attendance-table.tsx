"use client";

import { useMemo, useState } from "react";
import { Search, SearchX } from "lucide-react";
import type { AttendanceStatus, Worker } from "@/types";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";

export const attendanceMeta: Record<AttendanceStatus, { label: string; badge: string }> = {
  present: { label: "Present", badge: "bg-success/10 text-success" },
  late: { label: "Late", badge: "bg-warning/10 text-warning" },
  absent: { label: "Absent", badge: "bg-danger/10 text-danger" },
};

const PAGE = 20;
const selectClass = "h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

// Aaj ki attendance: search + contractor filter + status chips.
// projectOptions diya ho to project filter + project naam bhi dikhta hai (global /workforce page).
export function AttendanceTable({
  workers,
  contractorNames,
  projectOptions,
}: {
  workers: Worker[];
  contractorNames: Record<string, string>;
  projectOptions?: { id: string; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("all");
  const [contractor, setContractor] = useState("all");
  const [status, setStatus] = useState<AttendanceStatus | "all">("all");
  const [limit, setLimit] = useState(PAGE);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter(
      (w) =>
        (project === "all" || w.projectId === project) &&
        (contractor === "all" || w.contractorId === contractor) &&
        (status === "all" || w.status === status) &&
        (!q || w.name.toLowerCase().includes(q) || w.id.toLowerCase().includes(q)),
    );
  }, [workers, query, project, contractor, status]);

  const projectNames = Object.fromEntries((projectOptions ?? []).map((p) => [p.id, p.name]));
  const totalWages = visible.reduce((s, w) => s + w.wage, 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
        <h2 className="text-sm font-semibold lg:mr-auto">Worker Attendance · Today</h2>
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
            aria-label="Filter by project"
          >
            <option value="all">All projects</option>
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
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <SearchX size={26} className="text-muted" />
          <p className="mt-3 font-medium">No workers found</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Worker</th>
                <th className="px-4 py-2.5 font-medium">Contractor</th>
                <th className="px-4 py-2.5 font-medium">In</th>
                <th className="px-4 py-2.5 font-medium">Out</th>
                <th className="px-4 py-2.5 text-right font-medium">Wages</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.slice(0, limit).map((w) => (
                <tr key={w.id} className={cn(w.status === "absent" && "bg-danger/[0.03]")}>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold">
                        {w.name[0]}
                      </span>
                      <div>
                        <p className="font-medium">{w.name}</p>
                        <p className="text-xs text-muted">{w.id} · {w.skill}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {contractorNames[w.contractorId]}
                    {projectOptions && <p className="text-xs">{projectNames[w.projectId]}</p>}
                  </td>
                  <td className={cn("px-4 py-2.5 tabular-nums", w.status === "late" && "font-medium text-warning")}>{w.inTime ?? "—"}</td>
                  <td className="px-4 py-2.5 tabular-nums">{w.outTime ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{w.wage ? `₹${w.wage}` : "—"}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", attendanceMeta[w.status].badge)}>
                      {attendanceMeta[w.status].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted">
        <span>
          {visible.length} workers · Total wages <span className="font-semibold text-foreground">₹{totalWages.toLocaleString("en-IN")}</span>
        </span>
        {visible.length > limit && (
          <button onClick={() => setLimit(limit + PAGE)} className={cn(buttonStyles("outline"), "h-8 text-xs")}>
            Show more ({visible.length - limit} remaining)
          </button>
        )}
      </div>
    </div>
  );
}
