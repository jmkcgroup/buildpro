import type { ChecklistStatus, ContractStatus, Health, IssueStatus, Priority } from "@/types";

// Contract status labels and badge colors
export const contractStatusMeta: Record<ContractStatus, { label: string; badge: string }> = {
  active: { label: "Active", badge: "bg-success/10 text-success" },
  expiring: { label: "Expiring soon", badge: "bg-warning/10 text-warning" },
  completed: { label: "Completed", badge: "bg-surface-muted text-muted" },
};

// Checklist status labels and colors
export const checklistStatusMeta: Record<ChecklistStatus, { label: string; badge: string; tile: string }> = {
  pending: { label: "Pending approval", badge: "bg-warning/10 text-warning", tile: "text-warning" },
  "in-progress": { label: "In progress", badge: "bg-info/10 text-info", tile: "text-info" },
  approved: { label: "Approved", badge: "bg-success/10 text-success", tile: "text-success" },
  rejected: { label: "Rejected", badge: "bg-danger/10 text-danger", tile: "text-danger" },
};

// Issue status labels and badge colors
export const issueStatusMeta: Record<IssueStatus | "pending", { label: string; badge: string; dot: string }> = {
  pending: { label: "Pending", badge: "bg-orange-500/10 text-orange-600 dark:text-orange-400", dot: "bg-orange-500" },
  open: { label: "Open", badge: "bg-warning/10 text-warning", dot: "bg-warning" },
  "in-progress": { label: "In Progress", badge: "bg-info/10 text-info", dot: "bg-info" },
  resolved: { label: "Resolved", badge: "bg-violet-500/10 text-violet-600 dark:text-violet-400", dot: "bg-violet-500" },
  closed: { label: "Closed", badge: "bg-success/10 text-success", dot: "bg-success" },
};

// "Pending" = still active, but someone said why it is not resolved yet
export const issueBucket = (i: { status: IssueStatus; pending?: string }) =>
  i.pending && (i.status === "open" || i.status === "in-progress") ? "pending" : i.status;

// Issue priority labels and badge colors
export const priorityMeta: Record<Priority, { label: string; badge: string }> = {
  critical: { label: "Critical", badge: "bg-danger/10 text-danger" },
  high: { label: "High", badge: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
  medium: { label: "Medium", badge: "bg-warning/10 text-warning" },
  low: { label: "Low", badge: "bg-info/10 text-info" },
};

// Project health labels and colors: the same across the whole app.
export const healthMeta: Record<Health, { label: string; color: string; badge: string }> = {
  "on-track": { label: "On Track", color: "var(--success)", badge: "bg-success/10 text-success" },
  "at-risk": { label: "At Risk", color: "var(--warning)", badge: "bg-warning/10 text-warning" },
  delayed: { label: "Delayed", color: "var(--danger)", badge: "bg-danger/10 text-danger" },
};
