// Dummy notifications (backend aane par API se aayenge)
export type Notification = {
  id: number;
  title: string;
  detail: string;
  time: string;
  type: "danger" | "warning" | "info" | "success";
  unread: boolean;
};

export const notifications: Notification[] = [
  { id: 1, title: "Critical issue open for 3+ days", detail: "Water leakage at 7th floor slab · Riverside Residency", time: "10 min ago", type: "danger", unread: true },
  { id: 2, title: "Checklist pending approval", detail: "Floor finishing quality check · Skyline Towers", time: "1 hour ago", type: "warning", unread: true },
  { id: 3, title: "Contractor delay reported", detail: "XYZ Build · Electricals stage · Green Valley", time: "3 hours ago", type: "warning", unread: true },
  { id: 4, title: "Stage completed", detail: "RCC stage marked complete · Green Valley", time: "Yesterday", type: "success", unread: false },
  { id: 5, title: "Worker replacement requested", detail: "6 workers · ABC Infra · Riverside Residency", time: "Yesterday", type: "info", unread: false },
];
