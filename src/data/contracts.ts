// Contracts: har type ka sirf 1 dummy example.
import type { Contract, ContractorSummary } from "@/types";
import { assignments, contractors } from "./contractors";
import { projects } from "./projects";
import { issues } from "./issues";
import { workers } from "./workforce";

export const contracts: Contract[] = [
  { id: "CT-2026-001", contractorId: "abc-infra", projectId: "sunrise", type: "Item rate", scope: "RCC frame work – Towers A to C", valueLakh: 640, paidLakh: 290, startDate: "2026-06-01", endDate: "2027-05-31", status: "active" },
  { id: "CT-2026-002", contractorId: "patil-elec", projectId: "skyline", type: "Lump sum", scope: "Complete electrical installation", valueLakh: 380, paidLakh: 310, startDate: "2026-03-01", endDate: "2026-12-31", status: "expiring" },
  { id: "CT-2026-003", contractorId: "omsai-labour", projectId: "riverside", type: "Labour supply", scope: "Unskilled labour – 60 workers/day", valueLakh: 95, paidLakh: 52, startDate: "2026-04-01", endDate: "2027-03-31", status: "active" },
  { id: "CT-2025-014", contractorId: "cleanpro", projectId: "crystal", type: "Rate contract", scope: "Post-construction deep cleaning", valueLakh: 18, paidLakh: 18, startDate: "2025-11-01", endDate: "2026-11-15", status: "completed" },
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
