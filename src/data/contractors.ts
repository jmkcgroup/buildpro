// Example contractors + which contractor is on which project.
import type { Assignment, Contractor } from "@/types";

export const contractors: Contractor[] = [];

export const assignments: Assignment[] = [];

export function getContractor(id: string) {
  return contractors.find((c) => c.id === id)!;
}

export function getAssignmentsByProject(projectId: string) {
  return assignments.filter((a) => a.projectId === projectId);
}

export function contractorsBehindCount() {
  return assignments.filter((a) => a.behindSchedule).length;
}
