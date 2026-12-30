// Dashboard numbers. All of them are calculated from backend records.
import type { Health, HealthSlice, Issue, IssuePriority, KeyAlert, Kpi, Priority, Project, StageCount, WeeklyIssues } from "@/types";
import { daysBetween, STAGES } from "@/lib/stages";
import { countByStatus } from "./issues";

export function buildDashboard(projects: Project[], issues: Issue[], contractorsBehind: number, pendingChecklists: number, labour: { present: number; gateEntries: number; replacements: number }) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const age = (from: string) => daysBetween(from, today);
  const total = projects.length;
  const overallProgress = total ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / total) : 0;

  const openIssues = issues.filter((i) => i.status === "open");
  const critical = openIssues.filter((i) => i.priority === "critical");
  const openCount = (p: Priority) => openIssues.filter((i) => i.priority === p).length;
  const raisedThisWeek = critical.filter((i) => age(i.raisedOn) < 7).length;
  const raisedThisMonth = openIssues.filter((i) => i.raisedOn.startsWith(today.slice(0, 7))).length;
  const health = (h: Health) => projects.filter((p) => p.health === h).length;

  const kpi = (id: string, label: string, value: string, icon: Kpi["icon"], href: string, text: string, good: boolean): Kpi =>
    ({ id, label, value, icon, href, trend: { text, direction: "up", good }, history: [] });
  const kpis: Kpi[] = [
    kpi("projects", "Active Sites", String(total), "projects", "/sites", `${health("on-track")} on track`, true),
    kpi("progress", "Overall Progress", `${overallProgress}%`, "progress", "/reports", "average of all sites", true),
    kpi("open-issues", "Open Issues", String(openIssues.length), "issues", "/issues", `${raisedThisMonth} raised this month`, !raisedThisMonth),
    { ...kpi("critical-issues", "Critical Issues", String(critical.length), "critical", "/issues", `${raisedThisWeek} this week`, !raisedThisWeek), highlight: true },
  ];

  const projectHealth: HealthSlice[] = [
    { key: "on-track", label: "On Track", value: health("on-track"), color: "var(--success)" },
    { key: "at-risk", label: "At Risk", value: health("at-risk"), color: "var(--warning)" },
    { key: "delayed", label: "Delayed", value: health("delayed"), color: "var(--danger)" },
  ];
  const attention = projects.find((p) => p.health === "delayed") ?? projects.find((p) => p.health === "at-risk");
  const needsAttention = attention && { id: attention.id, text: `${attention.name}, ${attention.area}: ${attention.stage} stage is ${attention.health === "delayed" ? "delayed" : "at risk"}` };

  const sitesByStage: StageCount[] = STAGES.map((s) => ({ stage: s.name, sites: projects.filter((p) => p.stage === s.name).length, color: s.color }));

  const issuePriority: IssuePriority[] = [
    { label: "Critical", count: openCount("critical"), color: "var(--danger)" },
    { label: "High", count: openCount("high"), color: "#f97316" },
    { label: "Medium", count: openCount("medium"), color: "#eab308" },
    { label: "Low", count: openCount("low"), color: "var(--info)" },
  ];
  const times = issues.flatMap((i) => (i.closedOn ? [daysBetween(i.raisedOn, i.closedOn)] : []));
  const avgDays = times.length ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : null;

  // W6 = the last 7 days
  const inWeek = (date: string | undefined, back: number) => !!date && age(date) >= back * 7 && age(date) < (back + 1) * 7;
  const weeklyIssues: WeeklyIssues[] = [5, 4, 3, 2, 1, 0].map((back) => ({
    week: `W${6 - back}`,
    raised: issues.filter((i) => inWeek(i.raisedOn, back)).length,
    closed: issues.filter((i) => inWeek(i.closedOn, back)).length,
  }));

  const keyAlerts: KeyAlert[] = [
    { id: "critical", count: critical.filter((i) => age(i.raisedOn) > 3).length, text: "Critical issues open for more than 3 days", severity: "danger", icon: "critical", href: "/issues" },
    { id: "checklist", count: pendingChecklists, text: "Checklists pending approval", severity: "warning", icon: "checklist", href: "/safety-quality" },
    { id: "contractor", count: contractorsBehind, text: "Contractors behind schedule", severity: "warning", icon: "contractor", href: "/contractors" },
    { id: "worker", count: labour.replacements, text: "Worker replacements needed", severity: "info", icon: "worker", href: "/workforce" },
  ];

  return {
    kpis, projectHealth, overallProgress, needsAttention, sitesByStage, issuePriority, avgDays, weeklyIssues, keyAlerts,
    issueStatus: countByStatus(issues), todayOnSite: { workers: labour.present, gateEntries: labour.gateEntries },
  };
}

export type Dashboard = ReturnType<typeof buildDashboard>;
