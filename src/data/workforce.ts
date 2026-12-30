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

const registered: Worker[] = [];

export const workers: Worker[] = registered.map(withProfile);

export const replacementRequests: ReplacementRequest[] = [];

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
    if (w.inTime) hours[Math.max(0, Math.min(Number(w.inTime.slice(0, 2)) - 6, 13))].in++;
    if (w.outTime) hours[Math.max(0, Math.min(Number(w.outTime.slice(0, 2)) - 6, 13))].out++;
  }
  return hours.map((h) => ({ label: `${h.hour > 12 ? h.hour - 12 : h.hour}${h.hour >= 12 ? "p" : "a"}`, in: h.in, out: h.out }));
}
