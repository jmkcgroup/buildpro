// Dummy issues: har project ke sirf 2 examples (dashboard, project tab aur Issues page yahin se padhte hain).
import type { Issue, Project } from "@/types";

export const issues: Issue[] = [
  { id: "IR-1001", projectId: "riverside", projectName: "Riverside Residency", title: "Water leakage at floor slab", stage: "Floor Finishing", location: "Block A, 3rd floor", priority: "critical", status: "open", assignedTo: "XYZ Build", raisedBy: "Quality Team", raisedOn: "2026-11-24" },
  { id: "IR-1002", projectId: "riverside", projectName: "Riverside Residency", title: "Uneven tile levels in lobby", stage: "Floor Finishing", location: "Block B, 1st floor", priority: "medium", status: "in-progress", assignedTo: "XYZ Build", raisedBy: "Supervisor", raisedOn: "2026-11-27" },
  { id: "IR-1003", projectId: "skyline", projectName: "Skyline Towers", title: "Exposed wiring near lift shaft", stage: "Electricals", location: "Block A, 5th floor", priority: "high", status: "open", assignedTo: "Patil Electricals", raisedBy: "Safety Team", raisedOn: "2026-11-29" },
  { id: "IR-1004", projectId: "skyline", projectName: "Skyline Towers", title: "DB box not earthed", stage: "Electricals", location: "Block B, 2nd floor", priority: "low", status: "closed", assignedTo: "Patil Electricals", raisedBy: "Project Engineer", raisedOn: "2026-11-10", resolvedOn: "2026-11-12", closedOn: "2026-11-13" },
];

export function getIssuesByProject(projectId: string) {
  return issues.filter((i) => i.projectId === projectId);
}

export function countByStatus(list: Issue[]) {
  return {
    open: list.filter((i) => i.status === "open").length,
    inProgress: list.filter((i) => i.status === "in-progress").length,
    resolved: list.filter((i) => i.status === "resolved").length,
    closed: list.filter((i) => i.status === "closed").length,
  };
}

// Latest open / in-progress issues (Overview tab ke liye)
export function getRecentIssues(p: Project, limit = 4) {
  return getIssuesByProject(p.id)
    .filter((i) => i.status === "open" || i.status === "in-progress")
    .sort((a, b) => b.raisedOn.localeCompare(a.raisedOn))
    .slice(0, limit);
}
