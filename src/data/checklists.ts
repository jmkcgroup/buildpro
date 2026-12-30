// and the Safety & Quality page read from here).
import type { Checklist, Project } from "@/types";


export const checklists: Checklist[] = [];

export function getChecklistsByProject(projectId: string) {
  return checklists.filter((c) => c.projectId === projectId);
}

export function pendingChecklistCount(project?: Project) {
  return checklists.filter((c) => c.status === "pending" && (!project || c.projectId === project.id)).length;
}
