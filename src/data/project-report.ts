// Project Report tab ka data: zyada tar existing data (issues, checklists, stages)
// se calculate hota hai. Cost data dummy hai: on-track thoda under budget,
// at-risk / delayed thoda over.
import type { Project } from "@/types";
import { DATA_AS_OF, daysBetween, isoToMs } from "@/lib/stages";
import { getIssuesByProject } from "./issues";
import { getChecklistsByProject } from "./checklists";
import { getProjectStages } from "./project-details";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const costFactor = { "on-track": 0.97, "at-risk": 1.04, delayed: 1.08 } as const;

// "2026-04-15" -> { y: 2026, m: 3 }
function ym(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return { y, m: m - 1 };
}

function monthLabel(y: number, m: number) {
  return `${MONTHS[m]} ${String(y).slice(2)}`;
}

// Project start se target tak har mahine ka cumulative planned vs actual kharch (₹ Cr)
function costCurve(p: Project) {
  const start = isoToMs(p.startDate);
  const span = isoToMs(p.targetDate) - start;
  const asOf = isoToMs(DATA_AS_OF);
  const factor = costFactor[p.health];
  const s = ym(p.startDate);
  const e = ym(p.targetDate);
  const points: { label: string; planned: number; actual: number | null }[] = [];

  const months = (e.y - s.y) * 12 + (e.m - s.m) + 1;

  for (let i = 0; i < months; i++) {
    const y = s.y + Math.floor((s.m + i) / 12);
    const m = (s.m + i) % 12;
    const monthEnd = Math.min(Date.UTC(y, m + 1, 0), isoToMs(p.targetDate));
    const t = Math.min(Math.max((monthEnd - start) / span, 0), 1);
    const planned = p.budgetCr * (3 * t * t - 2 * t * t * t); // S-curve
    const drift = 1 + (factor - 1) * t * 2 + Math.sin(i * 1.7) * 0.015;
    const inPast = Date.UTC(y, m, 1) <= asOf;
    points.push({
      label: monthLabel(y, m),
      planned: Math.round(planned * 100) / 100,
      actual: inPast ? Math.round(planned * drift * 100) / 100 : null,
    });
  }
  return points;
}

export function getProjectReport(p: Project) {
  const issues = getIssuesByProject(p.id);
  const closed = issues.filter((i) => i.status === "closed" && i.closedOn);
  const avgResolution = closed.length
    ? Math.round((closed.reduce((s, i) => s + daysBetween(i.raisedOn, i.closedOn!), 0) / closed.length) * 10) / 10
    : 0;

  // Pichhle 6 poore mahine: raised vs closed
  const asOf = ym(DATA_AS_OF);
  const issueTrend = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(Date.UTC(asOf.y, asOf.m - 6 + k, 1));
    const key = d.toISOString().slice(0, 7); // "2026-06"
    return {
      label: monthLabel(d.getUTCFullYear(), d.getUTCMonth()),
      raised: issues.filter((i) => i.raisedOn.startsWith(key)).length,
      closed: issues.filter((i) => i.closedOn?.startsWith(key)).length,
    };
  });

  const cost = costCurve(p);
  const lastActual = [...cost].reverse().find((c) => c.actual !== null);
  const spent = lastActual?.actual ?? 0;
  const plannedToDate = lastActual?.planned ?? 0;
  const variancePct = plannedToDate ? Math.round(((spent - plannedToDate) / plannedToDate) * 1000) / 10 : 0;

  const checklists = getChecklistsByProject(p.id);
  const reviewed = checklists.filter((c) => c.status === "approved" || c.status === "rejected");
  const items = checklists.flatMap((c) => c.items);

  return {
    progress: p.progress,
    issuesClosed: closed.length,
    issuesTotal: issues.length,
    avgResolution,
    stages: getProjectStages(p),
    issueTrend,
    cost: {
      points: cost,
      budget: p.budgetCr,
      spent,
      plannedToDate,
      variancePct,
      usedPct: Math.round((spent / p.budgetCr) * 100),
    },
    safety: {
      total: checklists.length,
      safety: checklists.filter((c) => c.type === "safety").length,
      quality: checklists.filter((c) => c.type === "quality").length,
      passRate: reviewed.length ? Math.round((reviewed.filter((c) => c.status === "approved").length / reviewed.length) * 100) : 100,
      failedItems: items.filter((i) => i.result === "not-ok").length,
      pending: checklists.filter((c) => c.status === "pending").length,
    },
  };
}

export type ProjectReport = ReturnType<typeof getProjectReport>;
