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
  {"id":"W-10001","name":"Rahul B.","projectId":"sunrise","contractorId":"xyz-build","skill":"Semi-skilled","status":"present","inTime":"08:41","wage":750,"kyc":"verified"},
  {"id":"W-10002","name":"Arjun V.","projectId":"sunrise","contractorId":"xyz-build","skill":"Skilled","status":"absent","wage":0,"kyc":"verified"},
  {"id":"W-10003","name":"Santosh K.","projectId":"sunrise","contractorId":"xyz-build","skill":"Helper","status":"present","inTime":"08:44","wage":600,"kyc":"verified"},
  {"id":"W-10004","name":"Deepak M.","projectId":"sunrise","contractorId":"xyz-build","skill":"Skilled","status":"late","inTime":"09:35","wage":950,"kyc":"pending"},
  {"id":"W-10005","name":"Imran S.","projectId":"sunrise","contractorId":"patil-elec","skill":"Skilled","status":"present","inTime":"08:26","wage":950,"kyc":"verified"},
  {"id":"W-10006","name":"Nilesh G.","projectId":"sunrise","contractorId":"patil-elec","skill":"Helper","status":"present","inTime":"08:30","wage":600,"kyc":"verified"},
  {"id":"W-10007","name":"Vijay T.","projectId":"metro","contractorId":"patil-elec","skill":"Helper","status":"late","inTime":"09:40","outTime":"18:05","wage":600,"kyc":"pending"},
  {"id":"W-10008","name":"Mahesh P.","projectId":"metro","contractorId":"patil-elec","skill":"Skilled","status":"present","inTime":"08:05","outTime":"17:50","wage":950,"kyc":"verified"},
  {"id":"W-10009","name":"Suresh D.","projectId":"metro","contractorId":"xyz-build","skill":"Helper","status":"absent","wage":0,"kyc":"verified"},
  {"id":"W-10010","name":"Ganesh L.","projectId":"greenview","contractorId":"om-civil","skill":"Skilled","status":"present","inTime":"07:50","wage":950,"kyc":"verified"},
  {"id":"W-10011","name":"Ramesh K.","projectId":"greenview","contractorId":"om-civil","skill":"Semi-skilled","status":"present","inTime":"07:55","wage":750,"kyc":"verified"},
  {"id":"W-10012","name":"Salim M.","projectId":"greenview","contractorId":"om-civil","skill":"Helper","status":"absent","wage":0,"kyc":"verified"},
];

export const workers: Worker[] = registered.map(withProfile);

export const replacementRequests: ReplacementRequest[] = [
  {"id":"RR-sunrise-1","projectId":"sunrise","contractorId":"xyz-build","workerName":"Arjun V.","reason":"Absent for 3+ days","raisedOn":"2026-12-16"},
  {"id":"RR-metro-1","projectId":"metro","contractorId":"xyz-build","workerName":"Suresh D.","reason":"Left the site","raisedOn":"2026-12-12"},
  {"id":"RR-greenview-1","projectId":"greenview","contractorId":"om-civil","workerName":"Salim M.","reason":"Medical leave","raisedOn":"2026-12-15"},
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
    if (w.inTime) hours[Math.max(0, Math.min(Number(w.inTime.slice(0, 2)) - 6, 13))].in++;
    if (w.outTime) hours[Math.max(0, Math.min(Number(w.outTime.slice(0, 2)) - 6, 13))].out++;
  }
  return hours.map((h) => ({ label: `${h.hour > 12 ? h.hour - 12 : h.hour}${h.hour >= 12 ? "p" : "a"}`, in: h.in, out: h.out }));
}
