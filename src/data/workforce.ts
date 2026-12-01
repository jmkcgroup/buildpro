// Workers, aaj ki attendance, gate entries aur replacement requests (main dummy data).
// Step 8 (Workforce & Gate Pass) bhi yahin se padhega.
// Totals dashboard se match: 1,284 workers on-site, 1,420 gate entries, 18 replacements.
import type { ReplacementRequest, Worker } from "@/types";
import { addDays, DATA_AS_OF } from "@/lib/stages";
import { projects } from "./projects";
import { assignments } from "./contractors";

const TOTAL_PRESENT = 1284;
const TOTAL_GATE_ENTRIES = 1420; // workers + visitors / material vehicles
const WAGES = { Skilled: 950, "Semi-skilled": 750, Helper: 600 } as const;

const firstNames = [
  "Ramesh", "Salim", "Mahesh", "Suresh", "Ganesh", "Raju", "Anil", "Vijay", "Santosh", "Prakash",
  "Imran", "Deepak", "Manoj", "Sunil", "Ravi", "Ajay", "Kishor", "Dinesh", "Arjun", "Bhavesh",
  "Rahul", "Nitin", "Sachin", "Yusuf", "Amol", "Vinod", "Ashok", "Gopal", "Mohan", "Rakesh",
];
const lastInitials = "ABDGJKMPRSTVY";

const replacementReasons = ["Absent for 3+ days", "Skill mismatch", "Medical leave", "Left the site", "Safety violation"];
const replacementsByProject: Record<string, number> = {
  riverside: 4, skyline: 4, "palm-grove": 3, lakeview: 2, "metro-plaza": 2, emerald: 2, orchid: 1,
};

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function hhmm(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

// Total ko weights ke hisaab se baanto (sum exactly total rahe)
function split(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((w) => Math.floor((total * w) / sum));
  let left = total - parts.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % parts.length, left--) parts[i]++;
  return parts;
}

const presentByProject = split(TOTAL_PRESENT, projects.map((p) => p.sites));
const gateByProject = split(TOTAL_GATE_ENTRIES - TOTAL_PRESENT, projects.map((p) => p.sites)).map((v, i) => v + presentByProject[i]);

function buildWorkers(): Worker[] {
  const all: Worker[] = [];
  let seq = 10001;

  projects.forEach((p, pi) => {
    const r = seeded(pi + 101);
    const projectAssignments = assignments.filter((a) => a.projectId === p.id);
    // Pehla contractor sabse bada
    const present = split(presentByProject[pi], projectAssignments.map((_, i) => (i === 0 ? 3 : i === 1 ? 2 : 1)));

    projectAssignments.forEach((a, ai) => {
      const absent = Math.max(1, Math.round(present[ai] * (a.behindSchedule ? 0.15 : 0.07)));
      for (let w = 0; w < present[ai] + absent; w++) {
        const isAbsent = w >= present[ai];
        const late = !isAbsent && r() < (a.behindSchedule ? 0.18 : 0.08);
        const x = r();
        const skill = x < 0.35 ? "Skilled" : x < 0.75 ? "Semi-skilled" : "Helper";
        const inMin = late ? 9 * 60 + 15 + Math.floor(r() * 75) : 7 * 60 + 30 + Math.floor(r() * 90);
        const outMin = 17 * 60 + 30 + Math.floor(r() * 90);
        all.push({
          id: `W-${seq++}`,
          name: `${firstNames[Math.floor(r() * firstNames.length)]} ${lastInitials[Math.floor(r() * lastInitials.length)]}.`,
          projectId: p.id,
          contractorId: a.contractorId,
          skill,
          status: isAbsent ? "absent" : late ? "late" : "present",
          inTime: isAbsent ? undefined : hhmm(inMin),
          outTime: isAbsent ? undefined : hhmm(outMin),
          wage: isAbsent ? 0 : WAGES[skill],
          kyc: r() < 0.94 ? "verified" : "pending",
        });
      }
    });
  });
  return all;
}

export const workers: Worker[] = buildWorkers();

export const replacementRequests: ReplacementRequest[] = projects.flatMap((p) => {
  const absentees = workers.filter((w) => w.projectId === p.id && w.status === "absent");
  return Array.from({ length: replacementsByProject[p.id] ?? 0 }, (_, i) => {
    const w = absentees[i % Math.max(absentees.length, 1)];
    return {
      id: `RR-${p.id}-${i + 1}`,
      projectId: p.id,
      contractorId: w.contractorId,
      workerName: w.name,
      reason: replacementReasons[i % replacementReasons.length],
      raisedOn: addDays(DATA_AS_OF, -(i % 3)),
    };
  });
});

export function getWorkersByProject(projectId: string) {
  return workers.filter((w) => w.projectId === projectId);
}

export function getReplacementsByProject(projectId: string) {
  return replacementRequests.filter((r) => r.projectId === projectId);
}

export function gateEntriesFor(projectId?: string) {
  if (!projectId) return TOTAL_GATE_ENTRIES;
  return gateByProject[projects.findIndex((p) => p.id === projectId)];
}

export function presentCount(projectId?: string) {
  return workers.filter((w) => w.status !== "absent" && (!projectId || w.projectId === projectId)).length;
}

// Ghante ke hisaab se gate In / Out (6 AM - 7 PM)
export function gateActivity(list: Worker[]) {
  const hours = Array.from({ length: 14 }, (_, i) => ({ hour: 6 + i, in: 0, out: 0 }));
  for (const w of list) {
    if (w.inTime) hours[Number(w.inTime.slice(0, 2)) - 6].in++;
    if (w.outTime) hours[Math.min(Number(w.outTime.slice(0, 2)) - 6, 13)].out++;
  }
  return hours.map((h) => ({ label: `${h.hour > 12 ? h.hour - 12 : h.hour}${h.hour >= 12 ? "p" : "a"}`, in: h.in, out: h.out }));
}
