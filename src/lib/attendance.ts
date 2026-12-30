// Attendance date-range filter and totals (workforce). Records come from the backend.
import type { AttendanceStatus, Worker } from "@/types";
import { addDays, formatDate } from "@/lib/stages";

export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export type AttendanceRecord = {
  workerId: string;
  projectId: string;
  contractorId: string;
  date: string; // ISO
  status: AttendanceStatus;
  inTime?: string;
  outTime?: string;
  wage: number;
};

export type RangePreset = "today" | "yesterday" | "week" | "month" | "all" | "custom";

export const PRESETS: { id: RangePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "1 Week" },
  { id: "month", label: "1 Month" },
  { id: "all", label: "Since Start" },
];

export type DateRange = { preset: RangePreset; from: string; to: string };

// "Since start": older than any record
export const earliestStart = () => "2020-01-01";

export function resolveRange(preset: RangePreset, _projectId?: string, custom?: { from: string; to: string }): DateRange {
  const today = todayIST();
  switch (preset) {
    case "yesterday": return { preset, from: addDays(today, -1), to: addDays(today, -1) };
    case "week": return { preset, from: addDays(today, -6), to: today };
    case "month": return { preset, from: addDays(today, -29), to: today };
    case "all": return { preset, from: earliestStart(), to: today };
    case "custom": {
      const c = custom ?? { from: today, to: today };
      return c.from <= c.to ? { preset, ...c } : { preset, from: c.to, to: c.from };
    }
    default: return { preset: "today", from: today, to: today };
  }
}

export const isSingleDay = (r: DateRange) => r.from === r.to;

export function rangeLabel(r: DateRange) {
  if (r.preset === "today") return "Today";
  if (r.preset === "yesterday") return "Yesterday";
  if (r.preset === "week") return "Last 7 days";
  if (r.preset === "month") return "Last 30 days";
  if (r.preset === "all") return "Since start";
  return r.from === r.to ? formatDate(r.from) : `${formatDate(r.from)} → ${formatDate(r.to)}`;
}

// Saved attendance of these workers, oldest first
export function buildAttendance(workers: Worker[]): AttendanceRecord[] {
  return workers.flatMap((w) => w.history ?? []).sort((x, y) => x.date.localeCompare(y.date));
}

export function inRange(records: AttendanceRecord[], r: DateRange) {
  return records.filter((x) => x.date >= r.from && x.date <= r.to);
}

export function summarize(records: AttendanceRecord[]) {
  const late = records.filter((x) => x.status === "late").length;
  const absent = records.filter((x) => x.status === "absent").length;
  const present = records.length - absent; // present + late
  const days = new Set(records.map((x) => x.date)).size;
  return {
    present, late, absent, total: records.length, days,
    wages: records.reduce((s, x) => s + x.wage, 0),
    avgPerDay: days ? Math.round(present / days) : 0,
    pct: records.length ? Math.round((present / records.length) * 100) : 0,
  };
}
