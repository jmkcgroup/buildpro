// Dummy workers (2 per project), today's attendance, gate entries and replacement requests (2).
// The Workforce page and dashboard read from here.
import type { ReplacementRequest, Worker } from "@/types";

// Dummy registration details (fixed per worker id)
const places = ["Baner", "Hinjewadi", "Wakad", "Kharadi", "Hadapsar", "Katraj", "Pimpri", "Bhosari", "Warje", "Yerawada"];
function withProfile(w: Worker): Worker {
  const n = (Number(w.id.slice(2)) * 7919) % 100_000;
  return {
    ...w,
    age: 20 + (n % 31),
    phone: `+91 98${String((n * 4801) % 100_000_000).padStart(8, "0")}`,
    address: `${places[n % places.length]}, Pune, Maharashtra`,
  };
}

const registered: Worker[] = [
  { id: "W-10001", name: "Ramesh K.", projectId: "riverside", contractorId: "xyz-build", skill: "Skilled", status: "present", inTime: "07:45", outTime: "17:50", wage: 950, kyc: "verified" },
  { id: "W-10002", name: "Salim M.", projectId: "riverside", contractorId: "patil-elec", skill: "Helper", status: "absent", wage: 0, kyc: "verified" },
  { id: "W-10003", name: "Mahesh P.", projectId: "skyline", contractorId: "patil-elec", skill: "Semi-skilled", status: "late", inTime: "09:30", outTime: "18:10", wage: 750, kyc: "pending" },
  { id: "W-10004", name: "Suresh D.", projectId: "skyline", contractorId: "xyz-build", skill: "Helper", status: "absent", wage: 0, kyc: "verified" },
];

export const workers: Worker[] = registered.map(withProfile);

export const replacementRequests: ReplacementRequest[] = [
  { id: "RR-riverside-1", projectId: "riverside", contractorId: "patil-elec", workerName: "Salim M.", reason: "Absent for 3+ days", raisedOn: "2026-12-01" },
  { id: "RR-skyline-1", projectId: "skyline", contractorId: "xyz-build", workerName: "Suresh D.", reason: "Left the site", raisedOn: "2026-11-30" },
];

export function getWorkersByProject(projectId: string) {
  return workers.filter((w) => w.projectId === projectId);
}

export function getReplacementsByProject(projectId: string) {
  return replacementRequests.filter((r) => r.projectId === projectId);
}

// Gate entries = workers who came in through the gate today (those with inTime)
export function gateEntriesFor(projectId?: string) {
  return workers.filter((w) => w.inTime && (!projectId || w.projectId === projectId)).length;
}

export function presentCount(projectId?: string) {
  return workers.filter((w) => w.status !== "absent" && (!projectId || w.projectId === projectId)).length;
}

// Hourly gate In / Out (6 AM - 7 PM)
export function gateActivity(list: { inTime?: string; outTime?: string }[]) {
  const hours = Array.from({ length: 14 }, (_, i) => ({ hour: 6 + i, in: 0, out: 0 }));
  for (const w of list) {
    if (w.inTime) hours[Number(w.inTime.slice(0, 2)) - 6].in++;
    if (w.outTime) hours[Math.min(Number(w.outTime.slice(0, 2)) - 6, 13)].out++;
  }
  return hours.map((h) => ({ label: `${h.hour > 12 ? h.hour - 12 : h.hour}${h.hour >= 12 ? "p" : "a"}`, in: h.in, out: h.out }));
}
