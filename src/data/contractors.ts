// Contractors + kaunsa contractor kis project par (main dummy data).
// Step 5 (Contracts & Contractors) bhi yahin se padhega.
// Assignments ka total = projects ke "contractors" count (50); 6 behind schedule.
import type { Assignment, Contractor } from "@/types";
import { projects } from "./projects";

export const contractors: Contractor[] = [
  { id: "abc-infra", name: "ABC Infra", trade: "Civil / RCC", rating: 4.4, phone: "+91 98220 11001" },
  { id: "shree", name: "Shree Constructions", trade: "Civil / RCC", rating: 4.1, phone: "+91 98220 11002" },
  { id: "xyz-build", name: "XYZ Build", trade: "Flooring", rating: 3.8, phone: "+91 98220 11003" },
  { id: "royal-tiles", name: "Royal Tiles & Co.", trade: "Flooring", rating: 4.3, phone: "+91 98220 11004" },
  { id: "patil-elec", name: "Patil Electricals", trade: "Electrical", rating: 4.5, phone: "+91 98220 11005" },
  { id: "powerline", name: "PowerLine Services", trade: "Electrical", rating: 3.9, phone: "+91 98220 11006" },
  { id: "modern-int", name: "Modern Interiors", trade: "Interiors", rating: 4.2, phone: "+91 98220 11007" },
  { id: "sai-plumbing", name: "Sai Plumbing Works", trade: "Plumbing", rating: 4.0, phone: "+91 98220 11008" },
  { id: "cleanpro", name: "CleanPro Facility", trade: "Housekeeping", rating: 4.6, phone: "+91 98220 11009" },
  { id: "steelfab", name: "SteelFab Works", trade: "Steel & Fabrication", rating: 4.0, phone: "+91 98220 11010" },
  { id: "bluesky", name: "BlueSky Scaffolding", trade: "Scaffolding", rating: 4.2, phone: "+91 98220 11011" },
  { id: "deccan-wp", name: "Deccan Waterproofing", trade: "Waterproofing", rating: 3.7, phone: "+91 98220 11012" },
  { id: "kumar-paint", name: "Kumar Painters", trade: "Painting", rating: 4.1, phone: "+91 98220 11013" },
  { id: "omsai-labour", name: "Om Sai Labour Supply", trade: "General Labour", rating: 3.6, phone: "+91 98220 11014" },
];

// Stage ke hisaab se kaun se contractors pehle lagte hain
const preferred: Record<string, string[]> = {
  RCC: ["abc-infra", "shree", "steelfab", "bluesky", "omsai-labour", "deccan-wp", "cleanpro"],
  "Floor Finishing": ["xyz-build", "royal-tiles", "deccan-wp", "omsai-labour", "bluesky", "abc-infra", "cleanpro"],
  Electricals: ["patil-elec", "powerline", "omsai-labour", "bluesky", "kumar-paint", "xyz-build", "cleanpro"],
  "Interior & Services": ["modern-int", "sai-plumbing", "kumar-paint", "patil-elec", "omsai-labour", "cleanpro", "deccan-wp"],
  Handover: ["cleanpro", "modern-int", "kumar-paint", "omsai-labour", "patil-elec"],
};

// Behind schedule assignments (kul 6): delayed/at-risk projects ke main contractors
const behind: Record<string, number> = { skyline: 2, "palm-grove": 1, lakeview: 1, "metro-plaza": 1, emerald: 1 };

export const assignments: Assignment[] = projects.flatMap((p) =>
  preferred[p.stage].slice(0, p.contractors).map((contractorId, i) => ({
    projectId: p.id,
    contractorId,
    behindSchedule: i < (behind[p.id] ?? 0),
  })),
);

export function getContractor(id: string) {
  return contractors.find((c) => c.id === id)!;
}

export function getAssignmentsByProject(projectId: string) {
  return assignments.filter((a) => a.projectId === projectId);
}

export function contractorsBehindCount() {
  return assignments.filter((a) => a.behindSchedule).length;
}
