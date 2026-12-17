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
  {"id":1,"title":"Critical issue open for 3+ days","detail":"Water leakage at bathroom slab · Sunrise Enclave","time":"10 min ago","type":"danger","unread":true,"category":"issues"},
  {"id":2,"title":"Checklist failed","detail":"Electrical installation check rejected · Metro Business Park","time":"1 hour ago","type":"danger","unread":true,"category":"checklists"},
  {"id":3,"title":"Contractor behind schedule","detail":"Patil Electricals · Metro Business Park","time":"3 hours ago","type":"warning","unread":true,"category":"contractors"},
  {"id":4,"title":"Contract expiring","detail":"CT-2026-003 ends on 31 Dec · Patil Electricals","time":"Yesterday","type":"warning","unread":true,"category":"contractors"},
  {"id":5,"title":"Stage completed","detail":"RCC finished · Sunrise Enclave","time":"Yesterday","type":"success","unread":false,"category":"stages"},
  {"id":6,"title":"Replacement requested","detail":"Arjun V. absent for 3+ days · Sunrise Enclave","time":"Yesterday","type":"info","unread":true,"category":"workforce"},
];
