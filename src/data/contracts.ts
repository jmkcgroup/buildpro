// Contracts: sirf 2 dummy examples.
import type { Contract, ContractorSummary } from "@/types";
import { assignments, contractors } from "./contractors";
import { projects } from "./projects";
import { issues } from "./issues";
import { workers } from "./workforce";

export const contracts: Contract[] = [
  { id: "CT-2026-001", contractorId: "xyz-build", projectId: "riverside", type: "Item rate", scope: "Flooring & tiling – Blocks A and B", valueLakh: 240, paidLakh: 130, startDate: "2026-06-01", endDate: "2027-03-31", status: "active" },
  { id: "CT-2026-002", contractorId: "patil-elec", projectId: "skyline", type: "Lump sum", scope: "Complete electrical installation", valueLakh: 380, paidLakh: 310, startDate: "2026-03-01", endDate: "2026-12-31", status: "expiring" },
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
