// Dummy notifications (will come from the API once the backend exists)
export type Notification = {
  id: number;
  title: string;
  detail: string;
  time: string;
  type: "danger" | "warning" | "info" | "success";
  unread: boolean;
  category: NotifyCategory;
};

// These categories are toggled on/off in Settings > Notifications
export const notifyCategories = {
  issues: { label: "Issues", hint: "Critical / overdue issues" },
  checklists: { label: "Checklists & inspections", hint: "Pending approvals, failed checks" },
  contractors: { label: "Contractors", hint: "Delays and contract alerts" },
  stages: { label: "Stage progress", hint: "Stage started / completed" },
  workforce: { label: "Workforce", hint: "Replacement requests, attendance" },
} as const;
export type NotifyCategory = keyof typeof notifyCategories;

export const notifications: Notification[] = [
  { id: 1, title: "Critical issue open for 3+ days", detail: "Water leakage at floor slab · Riverside Residency", time: "10 min ago", type: "danger", unread: true, category: "issues" },
  { id: 2, title: "Checklist pending approval", detail: "Floor finishing quality check · Riverside Residency", time: "1 hour ago", type: "warning", unread: true, category: "checklists" },
];
