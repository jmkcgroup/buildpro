// Once the backend exists, this will come from the API.
import type { Project } from "@/types";

export const projects: Project[] = [];

export function getProject(id: string) {
  return projects.find((p) => p.id === id);
}
