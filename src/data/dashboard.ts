// Dashboard ka dummy data. Backend aane par ye API se aayega.
import type { HealthSlice, IssuePriority, KeyAlert, Kpi, StageCount, WeeklyIssues } from "@/types";
import type { Priority } from "@/types";
import { DATA_AS_OF, daysBetween, stageColor } from "@/lib/stages";
import { countByStatus, issues } from "./issues";
import { pendingChecklistCount } from "./checklists";
import { contractorsBehindCount } from "./contractors";
import { gateEntriesFor, presentCount, replacementRequests } from "./workforce";

export const kpis: Kpi[] = [
  {
    id: "projects",
    label: "Active Projects",
    value: "12",
    icon: "projects",
    href: "/projects",
    trend: { text: "2 this month", direction: "up", good: true },
    history: [8, 9, 9, 10, 10, 12],
  },
  {
    id: "sites",
    label: "Project Sites",
    value: "36",
    icon: "sites",
    href: "/sites",
    trend: { text: "4 this month", direction: "up", good: true },
    history: [24, 27, 29, 30, 32, 36],
  },
  {
    id: "progress",
    label: "Overall Progress",
    value: "78%",
    icon: "progress",
    href: "/reports",
    trend: { text: "3% vs last month", direction: "up", good: true },
    history: [61, 65, 69, 72, 75, 78],
  },
  {
    id: "open-issues",
    label: "Open Issues",
    value: "64",
    icon: "issues",
    href: "/issues",
    trend: { text: "8 this month", direction: "down", good: true },
    history: [85, 80, 78, 75, 72, 64],
  },
  {
    id: "critical-issues",
    label: "Critical Issues",
    value: "8",
    icon: "critical",
    href: "/issues",
    trend: { text: "2 this week", direction: "up", good: false },
    history: [5, 4, 6, 5, 6, 8],
    highlight: true,
  },
];

// ---------- 2B: Project health (12 active projects) ----------
export const overallProgress = 78;

export const projectHealth: HealthSlice[] = [
  { key: "on-track", label: "On Track", value: 7, color: "var(--success)" },
  { key: "at-risk", label: "At Risk", value: 3, color: "var(--warning)" },
  { key: "delayed", label: "Delayed", value: 2, color: "var(--danger)" },
];

export const needsAttention = {
  project: "Skyline Towers",
  location: "Hinjewadi",
  note: "Electricals stage running 18 days behind schedule",
};

// ---------- 2B: Sites by construction stage (total 36) ----------
export const sitesByStage: StageCount[] = [
  { stage: "RCC", sites: 10, color: stageColor("RCC") },
  { stage: "Floor Finishing", sites: 9, color: stageColor("Floor Finishing") },
  { stage: "Electricals", sites: 7, color: stageColor("Electricals") },
  { stage: "Interior & Services", sites: 6, color: stageColor("Interior & Services") },
  { stage: "Handover", sites: 4, color: stageColor("Handover") },
];

// ---------- 2C: Issues & resolution ----------
// Issues data (data/issues.ts) se calculate
export const issueStatus = countByStatus(issues);

const openIssues = issues.filter((i) => i.status === "open");
const openCount = (p: Priority) => openIssues.filter((i) => i.priority === p).length;

// Open critical issues jo 3 din se zyada purane hain (Key alerts)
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
  days: Math.round((closedIssues.reduce((s, i) => s + daysBetween(i.raisedOn, i.closedOn!), 0) / closedIssues.length) * 10) / 10,
  changeDays: 0.4,
  faster: true,
};

export const weeklyIssues: WeeklyIssues[] = [
  { week: "W1", raised: 18, closed: 14 },
  { week: "W2", raised: 22, closed: 19 },
  { week: "W3", raised: 16, closed: 21 },
  { week: "W4", raised: 20, closed: 24 },
  { week: "W5", raised: 15, closed: 22 },
  { week: "W6", raised: 14, closed: 20 },
];

// ---------- 2E: Key alerts ----------
export const keyAlerts: KeyAlert[] = [
  { id: "critical", count: criticalOverdue, text: "Critical issues open for more than 3 days", severity: "danger", icon: "critical", href: "/issues" },
  { id: "checklist", count: pendingChecklistCount(), text: "Checklists pending approval", severity: "warning", icon: "checklist", href: "/safety-quality" },
  { id: "contractor", count: contractorsBehindCount(), text: "Contractors behind schedule", severity: "warning", icon: "contractor", href: "/contractors" },
  { id: "worker", count: replacementRequests.length, text: "Worker replacements needed", severity: "info", icon: "worker", href: "/workforce" },
];

export const todayOnSite = { workers: presentCount(), gateEntries: gateEntriesFor() };
