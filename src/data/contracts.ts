// Contracts: only 2 dummy examples.
import type { Contract, ContractorSummary } from "@/types";
import { assignments, contractors } from "./contractors";
import { projects } from "./projects";
import { issues } from "./issues";
import { workers } from "./workforce";

export const contracts: Contract[] = [
  {"id":"CT-2026-001","contractorId":"xyz-build","projectId":"sunrise","type":"Item rate","scope":"Flooring & tiling – Block A","valueLakh":240,"paidLakh":96,"startDate":"2026-06-01","endDate":"2027-06-30","status":"active"},
  {"id":"CT-2026-002","contractorId":"patil-elec","projectId":"sunrise","type":"Labour supply","scope":"Electrical labour – Block A","valueLakh":85,"paidLakh":20,"startDate":"2026-10-01","endDate":"2027-07-31","status":"active"},
  {"id":"CT-2026-003","contractorId":"patil-elec","projectId":"metro","type":"Lump sum","scope":"Complete electrical installation","valueLakh":380,"paidLakh":310,"startDate":"2026-03-01","endDate":"2026-12-31","status":"expiring"},
  {"id":"CT-2026-004","contractorId":"xyz-build","projectId":"metro","type":"Item rate","scope":"Lobby and common area flooring","valueLakh":110,"paidLakh":110,"startDate":"2026-01-15","endDate":"2026-09-30","status":"completed"},
  {"id":"CT-2026-005","contractorId":"om-civil","projectId":"greenview","type":"Item rate","scope":"RCC structure – Block A","valueLakh":520,"paidLakh":75,"startDate":"2026-09-01","endDate":"2027-09-30","status":"active"},
];

export function getContractorSummaries(): ContractorSummary[] {
  return contractors.map((c) => ({
    ...c,
    projects: assignments
      .filter((a) => a.contractorId === c.id)
      .map((a) => ({ id: a.projectId, name: projects.find((p) => p.id === a.projectId)!.name, behind: a.behindSchedule })),
    workersToday: workers.filter((w) => w.contractorId === c.id && w.status !== "absent").length,
    openIssues: issues.filter((i) => i.assignedTo === c.name && (i.status === "open" || i.status === "in-progress")).length,
    contracts: contracts.filter((k) => k.contractorId === c.id),
  }));
}
