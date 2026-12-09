// Dummy projects (only 2 examples). The dashboard reads from here too.
// Once the backend exists, this will come from the API.
import type { Project } from "@/types";

export const projects: Project[] = [
  { id: "riverside", name: "Riverside Residency", area: "Baner", stage: "Floor Finishing", progress: 82, stageProgress: 68, health: "on-track", lat: 18.559, lng: 73.786, manager: "Amit Sharma", budgetCr: 28.4, startDate: "2026-04-01", targetDate: "2027-03-31", openIssues: 1, sites: 2, contractors: 2 },
  { id: "skyline", name: "Skyline Towers", area: "Hinjewadi", stage: "Electricals", progress: 68, stageProgress: 45, health: "delayed", lat: 18.591, lng: 73.738, manager: "Priya Kulkarni", budgetCr: 45, startDate: "2025-08-15", targetDate: "2027-06-30", openIssues: 1, sites: 2, contractors: 2 },
];

export function getProject(id: string) {
  return projects.find((p) => p.id === id);
}
