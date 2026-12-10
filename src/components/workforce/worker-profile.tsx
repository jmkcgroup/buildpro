"use client";

import { useEffect, useMemo } from "react";
import { X } from "lucide-react";
import type { AttendanceStatus, Worker } from "@/types";
import { cn } from "@/lib/utils";
import { buildAttendance, summarize } from "@/lib/attendance";
import { formatDate } from "@/lib/stages";

const badge = "rounded-full px-2 py-0.5 text-[11px] font-medium capitalize";
const tones: Record<AttendanceStatus, string> = {
  present: "bg-success/10 text-success",
  late: "bg-warning/10 text-warning",
  absent: "bg-danger/10 text-danger",
};

// One labour: registration details + attendance from project start till today
export function WorkerProfile({ worker: w, contractorName, onClose }: { worker: Worker; contractorName?: string; onClose: () => void }) {
  const history = useMemo(() => buildAttendance([w]).reverse(), [w]);
  const s = summarize(history);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const details = [
    ["Place", w.address],
    ["Contact no.", w.phone && <a href={`tel:${w.phone.replace(/ /g, "")}`} className="text-primary hover:underline">{w.phone}</a>],
    ["Skill", w.skill],
    ["Age", w.age && `${w.age} years`],
    ["Contractor", contractorName],
  ] as const;
  const totals = [
    ["Attendance", `${s.pct}%`, ""],
    ["Present", s.present, "text-success"],
    ["Late", s.late, "text-warning"],
    ["Absent", s.absent, "text-danger"],
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={w.name} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-2xl flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-start gap-4">
          {w.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={w.photo} alt={w.name} className="size-20 shrink-0 rounded-xl border border-border object-cover" />
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-2xl font-semibold text-primary">
              {w.name.split(" ").map((p) => p[0]).join("")}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">{w.name}</h2>
            <p className="mb-2 text-xs text-muted">{w.id}</p>
            <span className={cn(badge, w.kyc === "verified" ? tones.present : tones.late)}>KYC {w.kyc}</span>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-surface-muted hover:text-foreground">
            <X size={18} />
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          {details.map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-medium">{v || "-"}</dd></div>
          ))}
        </dl>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {totals.map(([k, v, tone]) => (
            <div key={k} className="rounded-xl border border-border p-3">
              <p className="text-xs text-muted">{k}</p>
              <p className={cn("text-xl font-semibold tabular-nums", tone)}>{v}</p>
            </div>
          ))}
        </div>

        <h3 className="text-sm font-semibold">Attendance history</h3>
        <div className="min-h-40 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
              <tr><th className="pb-2 font-medium">Date</th><th className="font-medium">Status</th><th className="font-medium">In</th><th className="font-medium">Out</th></tr>
            </thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.date} className="border-t border-border">
                  <td className="py-1.5">{formatDate(r.date)}</td>
                  <td><span className={cn(badge, tones[r.status])}>{r.status}</span></td>
                  <td className="tabular-nums">{r.inTime ?? "—"}</td>
                  <td className="tabular-nums">{r.outTime ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
