// Dashboard ka data. Zyada tar projects / issues / sites se calculate hota hai,
// sirf trend text aur weekly chart dummy hain. Backend aane par ye API se aayega.
import type { Health, HealthSlice, IssuePriority, KeyAlert, Kpi, Priority, StageCount, WeeklyIssues } from "@/types";
import { DATA_AS_OF, daysBetween, STAGES } from "@/lib/stages";
import { projects } from "./projects";
import { sites } from "./sites";
import { getProjectStages } from "./project-details";
import { countByStatus, issues } from "./issues";
import { pendingChecklistCount } from "./checklists";
import { contractorsBehindCount } from "./contractors";
import { gateEntriesFor, presentCount, replacementRequests } from "./workforce";

export const overallProgress = Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length);

const openIssues = issues.filter((i) => i.status === "open");
const openCount = (p: Priority) => openIssues.filter((i) => i.priority === p).length;

// history = sparkline ke liye dummy (pichhla mahina, ab)
export const kpis: Kpi[] = [
  {
    id: "projects",
    label: "Active Sites",
    value: String(projects.length),
    icon: "projects",
    href: "/sites",
    trend: { text: "1 this month", direction: "up", good: true },
    history: [Math.max(projects.length - 1, 0), projects.length],
  },
  {
    id: "progress",
    label: "Overall Progress",
    value: `${overallProgress}%`,
    icon: "progress",
    href: "/reports",
    trend: { text: "3% vs last month", direction: "up", good: true },
    history: [overallProgress - 3, overallProgress],
  },
  {
    id: "open-issues",
    label: "Open Issues",
    value: String(openIssues.length),
    icon: "issues",
    href: "/issues",
    trend: { text: "1 this month", direction: "down", good: true },
    history: [openIssues.length + 1, openIssues.length],
  },
  {
    id: "critical-issues",
    label: "Critical Issues",
    value: String(openCount("critical")),
    icon: "critical",
    href: "/issues",
    trend: { text: "1 this week", direction: "up", good: false },
    history: [0, openCount("critical")],
    highlight: true,
  },
];

// ---------- 2B: Project health ----------
const healthCount = (h: Health) => projects.filter((p) => p.health === h).length;

export const projectHealth: HealthSlice[] = [
  { key: "on-track", label: "On Track", value: healthCount("on-track"), color: "var(--success)" },
  { key: "at-risk", label: "At Risk", value: healthCount("at-risk"), color: "var(--warning)" },
  { key: "delayed", label: "Delayed", value: healthCount("delayed"), color: "var(--danger)" },
];

// Sabse zyada attention: delayed, nahi to at-risk, nahi to pehla project
const attention = projects.find((p) => p.health === "delayed") ?? projects.find((p) => p.health === "at-risk") ?? projects[0];
const attentionStage = getProjectStages(attention).find((s) => s.status === "in-progress");

export const needsAttention = {
  project: attention.name,
  location: attention.area,
  note: `${attention.stage} stage ${attentionStage?.schedule.text ?? "in progress"}`,
};

// ---------- 2B: Sites (blocks) by construction stage ----------
export const sitesByStage: StageCount[] = STAGES.map((s) => ({
  stage: s.name,
  sites: sites.filter((x) => x.stage === s.name).length,
  color: s.color,
}));

// ---------- 2C: Issues & resolution ----------
export const issueStatus = countByStatus(issues);

// Open issues jo 3 din se zyada purane critical hain (Key alerts)
export const criticalOverdue = openIssues.filter((i) => i.priority === "critical" && daysBetween(i.raisedOn, DATA_AS_OF) > 3).length;

// Sirf open issues
export const issuePriority: IssuePriority[] = [
  { label: "Critical", count: openCount("critical"), color: "var(--danger)" },
  { label: "High", count: openCount("high"), color: "#f97316" },
  { label: "Medium", count: openCount("medium"), color: "#eab308" },
  { label: "Low", count: openCount("low"), color: "var(--info)" },
];

// Closed issues ka average (raised -> closed). changeDays abhi dummy hai.
const closedIssues = issues.filter((i) => i.closedOn);
export const avgResolution = {
  days: closedIssues.length
    ? Math.round((closedIssues.reduce((s, i) => s + daysBetween(i.raisedOn, i.closedOn!), 0) / closedIssues.length) * 10) / 10
    : 0,
  changeDays: 0.4,
  faster: true,
};

export const weeklyIssues: WeeklyIssues[] = [
  { week: "W1", raised: 3, closed: 2 },
  { week: "W2", raised: 2, closed: 1 },
];

// ---------- 2E: Key alerts ----------
export const keyAlerts: KeyAlert[] = [
  { id: "critical", count: criticalOverdue, text: "Critical issues open for more than 3 days", severity: "danger", icon: "critical", href: "/issues" },
  { id: "checklist", count: pendingChecklistCount(), text: "Checklists pending approval", severity: "warning", icon: "checklist", href: "/safety-quality" },
  { id: "contractor", count: contractorsBehindCount(), text: "Contractors behind schedule", severity: "warning", icon: "contractor", href: "/contractors" },
  { id: "worker", count: replacementRequests.length, text: "Worker replacements needed", severity: "info", icon: "worker", href: "/workforce" },
];

export const todayOnSite = { workers: presentCount(), gateEntries: gateEntriesFor() };
