// Notifications shown in the header bell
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

export const notifications: Notification[] = [];
