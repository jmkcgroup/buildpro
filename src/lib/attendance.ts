// Attendance history + date-range filter (workforce).
// Worker = snapshot of today (DATA_AS_OF). Records for older days are generated from the project's startDate
// Built from seeded dummy data up to DATA_AS_OF (stays the same on refresh). When the real API arrives,
// just replace buildAttendance() with an API call (with from/to).
import type { AttendanceStatus, Worker } from "@/types";
import { projects } from "@/data/projects";
import { addDays, daysBetween, DATA_AS_OF, formatDate, isoToMs } from "@/lib/stages";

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

export function earliestStart(projectId?: string) {
  const list = projectId ? projects.filter((p) => p.id === projectId) : projects;
  return list.reduce((min, p) => (p.startDate < min ? p.startDate : min), DATA_AS_OF);
}

export function resolveRange(preset: RangePreset, projectId?: string, custom?: { from: string; to: string }): DateRange {
  const today = DATA_AS_OF;
  switch (preset) {
    case "yesterday": return { preset, from: addDays(today, -1), to: addDays(today, -1) };
    case "week": return { preset, from: addDays(today, -6), to: today };
    case "month": return { preset, from: addDays(today, -29), to: today };
    case "all": return { preset, from: earliestStart(projectId), to: today };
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

// Small seeded random (fixed per worker + date)
function rnd(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const WAGES = { Skilled: 950, "Semi-skilled": 750, Helper: 600 } as const;

// Record of all workers from project start to today. Sunday off.
export function buildAttendance(workers: Worker[], from = "0000-00-00", to = DATA_AS_OF): AttendanceRecord[] {
  const out: AttendanceRecord[] = [];
  for (const w of workers) {
    const start = projects.find((p) => p.id === w.projectId)?.startDate ?? DATA_AS_OF;
    const first = from > start ? from : start;
    const days = daysBetween(first, to);
    for (let i = 0; i <= days; i++) {
      const date = addDays(first, i);
      const base = { workerId: w.id, projectId: w.projectId, contractorId: w.contractorId, date };
      if (date === DATA_AS_OF) {
        out.push({ ...base, status: w.status, inTime: w.inTime, outTime: w.outTime, wage: w.wage });
        continue;
      }
      if (new Date(isoToMs(date)).getUTCDay() === 0) continue;
      const r = rnd(w.id + date);
      const status: AttendanceStatus = r < 0.08 ? "absent" : r < 0.18 ? "late" : "present";
      if (status === "absent") {
        out.push({ ...base, status, wage: 0 });
        continue;
      }
      const inMin = status === "late" ? 9 * 60 + 15 + Math.floor(rnd(w.id + date + "i") * 75) : 7 * 60 + 30 + Math.floor(rnd(w.id + date + "i") * 90);
      const outMin = 17 * 60 + 30 + Math.floor(rnd(w.id + date + "o") * 90);
      out.push({ ...base, status, inTime: hhmm(inMin), outTime: hhmm(outMin), wage: WAGES[w.skill] });
    }
  }
  return out;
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
