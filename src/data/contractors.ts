// Example contractors + which contractor is on which project.
import type { Assignment, Contractor } from "@/types";

export const contractors: Contractor[] = [
  {"id":"xyz-build","name":"XYZ Build","trade":"Flooring","rating":3.8,"phone":"+91 98220 11003"},
  {"id":"patil-elec","name":"Patil Electricals","trade":"Electrical","rating":4.5,"phone":"+91 98220 11005"},
  {"id":"om-civil","name":"Om Civil Works","trade":"Civil / RCC","rating":4.2,"phone":"+91 98220 11007"},
];

export const assignments: Assignment[] = [
  {"projectId":"sunrise","contractorId":"xyz-build","behindSchedule":false},
  {"projectId":"sunrise","contractorId":"patil-elec","behindSchedule":false},
  {"projectId":"metro","contractorId":"patil-elec","behindSchedule":true},
  {"projectId":"metro","contractorId":"xyz-build","behindSchedule":false},
  {"projectId":"greenview","contractorId":"om-civil","behindSchedule":false},
];

export function getContractor(id: string) {
  return contractors.find((c) => c.id === id)!;
}

export function getAssignmentsByProject(projectId: string) {
  return assignments.filter((a) => a.projectId === projectId);
}

export function contractorsBehindCount() {
  return assignments.filter((a) => a.behindSchedule).length;
}
