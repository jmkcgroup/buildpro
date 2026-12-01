// Saare projects ka main dummy data (dashboard bhi yahin se padhta hai).
// Totals dashboard se match: 12 projects, 36 sites, 64 open issues, health 7/3/2.
import type { Project } from "@/types";

export const projects: Project[] = [
  { id: "riverside", name: "Riverside Residency", area: "Baner", stage: "Floor Finishing", progress: 82, stageProgress: 68, health: "on-track", lat: 18.559, lng: 73.786, manager: "Amit Sharma", budgetCr: 28.4, startDate: "2026-04-01", targetDate: "2027-03-31", openIssues: 14, sites: 4, contractors: 5 },
  { id: "skyline", name: "Skyline Towers", area: "Hinjewadi", stage: "Electricals", progress: 68, stageProgress: 45, health: "delayed", lat: 18.591, lng: 73.738, manager: "Priya Kulkarni", budgetCr: 45, startDate: "2025-08-15", targetDate: "2027-06-30", openIssues: 11, sites: 5, contractors: 7 },
  { id: "green-valley", name: "Green Valley", area: "Wakad", stage: "Handover", progress: 92, stageProgress: 60, health: "on-track", lat: 18.598, lng: 73.765, manager: "Rohan Deshpande", budgetCr: 18.5, startDate: "2025-01-10", targetDate: "2026-12-31", openIssues: 2, sites: 2, contractors: 3 },
  { id: "sunrise", name: "Sunrise Heights", area: "Kharadi", stage: "RCC", progress: 34, stageProgress: 70, health: "on-track", lat: 18.551, lng: 73.941, manager: "Sneha Patil", budgetCr: 32, startDate: "2026-06-01", targetDate: "2028-03-31", openIssues: 4, sites: 3, contractors: 4 },
  { id: "lakeview", name: "Lakeview Enclave", area: "Hadapsar", stage: "Interior & Services", progress: 76, stageProgress: 55, health: "at-risk", lat: 18.508, lng: 73.926, manager: "Vikram Joshi", budgetCr: 26, startDate: "2025-05-20", targetDate: "2027-01-31", openIssues: 7, sites: 3, contractors: 6 },
  { id: "orchid", name: "Orchid Park", area: "Viman Nagar", stage: "Floor Finishing", progress: 58, stageProgress: 30, health: "on-track", lat: 18.567, lng: 73.914, manager: "Neha Gupta", budgetCr: 22.8, startDate: "2026-01-05", targetDate: "2027-09-30", openIssues: 5, sites: 3, contractors: 4 },
  { id: "metro-plaza", name: "Metro Plaza", area: "Kothrud", stage: "Electricals", progress: 64, stageProgress: 40, health: "at-risk", lat: 18.507, lng: 73.807, manager: "Amit Sharma", budgetCr: 38, startDate: "2025-10-01", targetDate: "2027-08-31", openIssues: 6, sites: 2, contractors: 5 },
  { id: "palm-grove", name: "Palm Grove", area: "Wagholi", stage: "RCC", progress: 22, stageProgress: 35, health: "delayed", lat: 18.58, lng: 73.983, manager: "Karan Mehta", budgetCr: 24, startDate: "2026-07-15", targetDate: "2028-06-30", openIssues: 8, sites: 4, contractors: 3 },
  { id: "silver-oak", name: "Silver Oak", area: "Undri", stage: "Interior & Services", progress: 81, stageProgress: 80, health: "on-track", lat: 18.456, lng: 73.917, manager: "Sneha Patil", budgetCr: 19.5, startDate: "2025-03-01", targetDate: "2027-02-28", openIssues: 3, sites: 3, contractors: 4 },
  { id: "crystal", name: "Crystal Court", area: "Aundh", stage: "Handover", progress: 95, stageProgress: 85, health: "on-track", lat: 18.558, lng: 73.807, manager: "Rohan Deshpande", budgetCr: 15.2, startDate: "2024-11-01", targetDate: "2026-12-20", openIssues: 1, sites: 2, contractors: 2 },
  { id: "emerald", name: "Emerald Bay", area: "Ravet", stage: "RCC", progress: 41, stageProgress: 50, health: "at-risk", lat: 18.648, lng: 73.744, manager: "Karan Mehta", budgetCr: 29, startDate: "2026-05-10", targetDate: "2028-01-31", openIssues: 2, sites: 3, contractors: 4 },
  { id: "horizon", name: "Horizon One", area: "Kondhwa", stage: "Floor Finishing", progress: 55, stageProgress: 20, health: "on-track", lat: 18.468, lng: 73.888, manager: "Neha Gupta", budgetCr: 21, startDate: "2026-02-01", targetDate: "2027-11-30", openIssues: 1, sites: 2, contractors: 3 },
];

export function getProject(id: string) {
  return projects.find((p) => p.id === id);
}
