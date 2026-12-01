// Safety & quality checklists ka main dummy data (project tab, dashboard alert
// aur Step 7 ka Safety & Quality page yahin se padhte hain).
// Kul "pending approval" = 12 (dashboard alert se match).
import type { Checklist, ChecklistStatus, Project } from "@/types";
import { addDays, DATA_AS_OF, ordinal } from "@/lib/stages";
import { projects } from "./projects";

type Template = { title: string; items: string[] };

const qualityByStage: Record<string, Template> = {
  RCC: {
    title: "Concrete Pour Checklist",
    items: ["Formwork alignment checked", "Reinforcement as per drawing", "Cover blocks placed", "Slump test done", "Cube samples taken", "Curing plan in place"],
  },
  "Floor Finishing": {
    title: "Quality Checklist – Floor Finishing",
    items: ["Tile laying as per specification", "Grout & level check", "Surface finish & alignment", "Waterproofing (bathroom)", "Final cleaning & handover check"],
  },
  Electricals: {
    title: "Electrical Installation Check",
    items: ["Conduit routing as per drawing", "Wire gauge verified", "DB earthing done", "Insulation resistance test", "Switch board heights checked"],
  },
  "Interior & Services": {
    title: "Plumbing & Interior Check",
    items: ["Pressure test passed", "Drain slopes verified", "Ceiling level checked", "Paint finish uniform", "Fixtures installed"],
  },
  Handover: {
    title: "Pre-Handover Inspection",
    items: ["Snag list closed", "Cleaning complete", "Meters connected", "Documents ready", "Keys tagged"],
  },
};

const safetyTemplates: Template[] = [
  {
    title: "Daily Site Safety Walk",
    items: ["Workers wearing helmets & shoes", "Safety nets installed", "First aid kit available", "Fire extinguishers checked", "Housekeeping done", "Barricading at open edges"],
  },
  {
    title: "Scaffolding Safety Check",
    items: ["Base plates & sole boards", "Guard rails fixed", "Toe boards in place", "Access ladder secured", "Inspection tag updated"],
  },
  {
    title: "Electrical Safety Check",
    items: ["ELCB working", "No loose cables", "Temporary DB covered", "Earthing verified", "Lockout / tagout followed"],
  },
];

const submitters = ["Rahul Pawar", "Anjali Desai", "Ganesh Shinde", "Pooja Bhosale", "Imran Shaikh", "Meera Nair"];

const rejectRemarks = [
  "Rework required: 2 items failed inspection.",
  "Photos missing for failed items. Please re-check and resubmit.",
];

// Pending approval per project (kul 12)
const pendingCount: Record<string, number> = {
  riverside: 3, skyline: 2, lakeview: 2, "metro-plaza": 1, "palm-grove": 1, orchid: 1, sunrise: 1, emerald: 1,
};

function buildChecklists(): Checklist[] {
  const all: Checklist[] = [];
  let seq = 301;

  projects.forEach((p, pi) => {
    const quality = qualityByStage[p.stage];
    let n = 0;

    function make(status: ChecklistStatus, daysAgo: number): Checklist {
      const isSafety = n % 2 === 1;
      const t = isSafety ? safetyTemplates[(pi + n) % safetyTemplates.length] : quality;
      const k = n++;
      const doneUpTo = status === "in-progress" ? Math.ceil(t.items.length / 2) : t.items.length;
      return {
        id: `CL-${seq++}`,
        projectId: p.id,
        projectName: p.name,
        title: t.title,
        type: isSafety ? "safety" : "quality",
        stage: p.stage,
        location: `Block ${"ABCD"[k % Math.min(p.sites, 4)]}, ${ordinal(1 + ((pi + k * 3) % 12))} floor`,
        items: t.items.map((text, i) => ({
          text,
          result: i >= doneUpTo ? "pending" : status === "rejected" && (i === 1 || i === 3) ? "not-ok" : "ok",
        })),
        status,
        submittedBy: submitters[(pi + k) % submitters.length],
        submittedOn: addDays(DATA_AS_OF, -daysAgo),
        remarks: status === "rejected" ? rejectRemarks[k % rejectRemarks.length] : undefined,
      };
    }

    for (let i = 0; i < (pendingCount[p.id] ?? 0); i++) all.push(make("pending", i % 4));
    for (let i = 0; i < (p.sites > 3 ? 2 : 1); i++) all.push(make("in-progress", 0));
    if (p.health !== "on-track") all.push(make("rejected", 2 + pi % 3));
    for (let i = 0; i < 4; i++) all.push(make("approved", 6 + i * 9 + (pi % 5)));
  });

  return all;
}

export const checklists: Checklist[] = buildChecklists();

export function getChecklistsByProject(projectId: string) {
  return checklists.filter((c) => c.projectId === projectId);
}

export function pendingChecklistCount(project?: Project) {
  return checklists.filter((c) => c.status === "pending" && (!project || c.projectId === project.id)).length;
}
