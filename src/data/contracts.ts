import type { Contract, ContractorSummary } from "@/types";
import { assignments, contractors } from "./contractors";
import { projects } from "./projects";
import { issues } from "./issues";
import { workers } from "./workforce";

export const contracts: Contract[] = [];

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
