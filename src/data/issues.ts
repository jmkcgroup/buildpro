import type { Issue, Project } from "@/types";

export const issues: Issue[] = [];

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

// Latest open / in-progress issues (for the Overview tab)
export function getRecentIssues(p: Project, limit = 4) {
  return getIssuesByProject(p.id)
    .filter((i) => i.status === "open" || i.status === "in-progress")
    .sort((a, b) => b.raisedOn.localeCompare(a.raisedOn))
    .slice(0, limit);
}
