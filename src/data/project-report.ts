// Project Report tab data, calculated from the backend's issues, checklists and stages.
import type { Checklist, Issue, Project } from "@/types";
import { daysBetween, todayIST } from "@/lib/stages";
import { getProjectStages } from "./project-details";

export type CostPoint = { label: string; planned: number; actual: number | null };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-04-15" -> { y: 2026, m: 3 }
function ym(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return { y, m: m - 1 };
}

function monthLabel(y: number, m: number) {
  return `${MONTHS[m]} ${String(y).slice(2)}`;
}


export function getProjectReport(p: Project, allIssues: Issue[], allChecklists: Checklist[]) {
  const issues = allIssues.filter((i) => i.projectId === p.id);
  const closed = issues.filter((i) => i.status === "closed" && i.closedOn);
  const avgResolution = closed.length
    ? Math.round((closed.reduce((s, i) => s + daysBetween(i.raisedOn, i.closedOn!), 0) / closed.length) * 10) / 10
    : 0;

  // Last 6 full months: raised vs closed
  const asOf = ym(todayIST());
  const issueTrend = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(Date.UTC(asOf.y, asOf.m - 6 + k, 1));
    const key = d.toISOString().slice(0, 7); // "2026-06"
    return {
      label: monthLabel(d.getUTCFullYear(), d.getUTCMonth()),
      raised: issues.filter((i) => i.raisedOn.startsWith(key)).length,
      closed: issues.filter((i) => i.closedOn?.startsWith(key)).length,
    };
  });

  const checklists = allChecklists.filter((c) => c.projectId === p.id);
  const reviewed = checklists.filter((c) => c.status === "approved" || c.status === "rejected");
  const items = checklists.flatMap((c) => c.items);

  return {
    progress: p.progress,
    issuesClosed: closed.length,
    issuesTotal: issues.length,
    avgResolution,
    stages: getProjectStages(p),
    issueTrend,
    // the backend keeps no spend per month yet, so only the budget is known
    cost: { points: [] as CostPoint[], budget: p.budgetCr },
    safety: {
      total: checklists.length,
      safety: checklists.filter((c) => c.type === "safety").length,
      quality: checklists.filter((c) => c.type === "quality").length,
      passRate: reviewed.length ? Math.round((reviewed.filter((c) => c.status === "approved").length / reviewed.length) * 100) : null,
      failedItems: items.filter((i) => i.result === "not-ok").length,
      pending: checklists.filter((c) => c.status === "pending").length,
    },
  };
}
