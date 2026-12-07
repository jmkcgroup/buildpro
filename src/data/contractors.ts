// Dummy contractors (sirf 2) + kaunsa contractor kis project par.
// Dono contractors dono projects par lage hain; skyline me 1 behind schedule.
import type { Assignment, Contractor } from "@/types";
import { projects } from "./projects";

export const contractors: Contractor[] = [
  { id: "xyz-build", name: "XYZ Build", trade: "Flooring", rating: 3.8, phone: "+91 98220 11003" },
  { id: "patil-elec", name: "Patil Electricals", trade: "Electrical", rating: 4.5, phone: "+91 98220 11005" },
];

// Stage ke hisaab se kaun sa contractor pehle (main) lagta hai
const preferred: Record<string, string[]> = {
  RCC: ["xyz-build", "patil-elec"],
  "Floor Finishing": ["xyz-build", "patil-elec"],
  Electricals: ["patil-elec", "xyz-build"],
  "Interior & Services": ["xyz-build", "patil-elec"],
  Handover: ["xyz-build", "patil-elec"],
};

// Behind schedule assignments
const behind: Record<string, number> = { skyline: 1 };

export const assignments: Assignment[] = projects.flatMap((p) =>
  preferred[p.stage].slice(0, p.contractors).map((contractorId, i) => ({
    projectId: p.id,
    contractorId,
    behindSchedule: i < (behind[p.id] ?? 0),
  })),
);

export function getContractor(id: string) {
  return contractors.find((c) => c.id === id)!;
}

export function getAssignmentsByProject(projectId: string) {
  return assignments.filter((a) => a.projectId === projectId);
}

export function contractorsBehindCount() {
  return assignments.filter((a) => a.behindSchedule).length;
}
