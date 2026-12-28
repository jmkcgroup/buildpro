// Contractor ranking (Reports 9C): score (0-100) from existing issues + assignments + rating.
// Score = closure rate 35 + resolution speed 25 + on-schedule 25 + rating 15.
// For those with no issues, the average of all others is used for closure/speed
// (otherwise contractors without data would appear at the top).
import { daysBetween } from "@/lib/stages";
import type { ContractorSummary, Issue } from "@/types";

export function getContractorRanking(contractors: ContractorSummary[], issues: Issue[]) {
  const base = contractors.map((c) => {
    const own = issues.filter((i) => i.assignedTo === c.name);
    const closed = own.filter((i) => i.status === "closed" && i.closedOn);
    const avgDays = closed.length
      ? Math.round((closed.reduce((s, i) => s + daysBetween(i.raisedOn, i.closedOn!), 0) / closed.length) * 10) / 10
      : 0;
    const sites = c.projects;
    return {
      ...c,
      closed: closed.length,
      total: own.length,
      avgDays,
      onTime: sites.filter((a) => !a.behind).length,
      sites: sites.length,
      closeRate: own.length ? closed.length / own.length : null,
      speed: closed.length ? Math.max(0, 1 - avgDays / 30) : null, // 30+ days = 0
    };
  });

  const avg = (vals: (number | null)[]) => {
    const v = vals.filter((x): x is number => x !== null);
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0.5;
  };
  const avgClose = avg(base.map((c) => c.closeRate));
  const avgSpeed = avg(base.map((c) => c.speed));

  return base
    .map((c) => ({
      ...c,
      score: Math.round(
        (c.closeRate ?? avgClose) * 35 +
          (c.speed ?? avgSpeed) * 25 +
          (c.sites ? c.onTime / c.sites : 1) * 25 +
          (c.rating / 5) * 15,
      ),
    }))
    .sort((a, b) => b.score - a.score);
}
