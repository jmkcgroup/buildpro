// Dummy checklists: har project ke sirf 2 examples (project tab, dashboard alert
// aur Safety & Quality page yahin se padhte hain).
import type { Checklist, Project } from "@/types";

const ok = (text: string) => ({ text, result: "ok" as const });
const bad = (text: string) => ({ text, result: "not-ok" as const });
const todo = (text: string) => ({ text, result: "pending" as const });

export const checklists: Checklist[] = [
  {
    id: "CL-301", projectId: "riverside", projectName: "Riverside Residency", title: "Quality Checklist – Floor Finishing", type: "quality", stage: "Floor Finishing", location: "Block A, 3rd floor",
    items: [ok("Tile laying as per specification"), ok("Grout & level check"), ok("Surface finish & alignment"), ok("Waterproofing (bathroom)"), ok("Final cleaning & handover check")],
    status: "pending", submittedBy: "Rahul Pawar", submittedOn: "2026-12-01",
  },
  {
    id: "CL-302", projectId: "riverside", projectName: "Riverside Residency", title: "Daily Site Safety Walk", type: "safety", stage: "Floor Finishing", location: "Block B, 1st floor",
    items: [ok("Workers wearing helmets & shoes"), ok("Safety nets installed"), ok("First aid kit available"), ok("Fire extinguishers checked"), ok("Housekeeping done"), ok("Barricading at open edges")],
    status: "approved", submittedBy: "Anjali Desai", submittedOn: "2026-11-25",
  },
  {
    id: "CL-303", projectId: "skyline", projectName: "Skyline Towers", title: "Electrical Installation Check", type: "quality", stage: "Electricals", location: "Block A, 5th floor",
    items: [ok("Conduit routing as per drawing"), bad("Wire gauge verified"), ok("DB earthing done"), bad("Insulation resistance test"), todo("Switch board heights checked")],
    status: "rejected", submittedBy: "Ganesh Shinde", submittedOn: "2026-11-29", remarks: "Rework required: 2 items failed inspection.",
  },
  {
    id: "CL-304", projectId: "skyline", projectName: "Skyline Towers", title: "Scaffolding Safety Check", type: "safety", stage: "Electricals", location: "Block B, 2nd floor",
    items: [ok("Base plates & sole boards"), ok("Guard rails fixed"), ok("Toe boards in place"), ok("Access ladder secured"), ok("Inspection tag updated")],
    status: "pending", submittedBy: "Pooja Bhosale", submittedOn: "2026-12-01",
  },
];

export function getChecklistsByProject(projectId: string) {
  return checklists.filter((c) => c.projectId === projectId);
}

export function pendingChecklistCount(project?: Project) {
  return checklists.filter((c) => c.status === "pending" && (!project || c.projectId === project.id)).length;
}
