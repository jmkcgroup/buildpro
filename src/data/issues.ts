// Saare projects ke issues ka main dummy data (dashboard, project tab aur
// Step 6 ka Issues page sab yahin se padhte hain).
// Totals dashboard se match: 64 open (8 critical / 22 high / 24 medium / 10 low),
// 48 in progress, 316 closed. Data seeded random se banta hai, isliye har baar same.
import type { Issue, IssueStatus, Priority, Project } from "@/types";
import { addDays, DATA_AS_OF, daysBetween, ordinal, STAGES } from "@/lib/stages";
import { projects } from "./projects";

type Template = { title: string; raisedBy: string };

const templates: Record<string, Template[]> = {
  RCC: [
    { title: "Honeycombing observed in column", raisedBy: "Quality Team" },
    { title: "Shuttering misaligned at slab edge", raisedBy: "Project Engineer" },
    { title: "Curing not done on beam for 2 days", raisedBy: "Quality Team" },
    { title: "Crack observed in beam", raisedBy: "Quality Team" },
    { title: "Rebar cover blocks missing", raisedBy: "Project Engineer" },
    { title: "Concrete cube test result low", raisedBy: "Quality Team" },
  ],
  "Floor Finishing": [
    { title: "Water leakage at floor slab", raisedBy: "Quality Team" },
    { title: "Uneven tile levels in lobby", raisedBy: "Supervisor" },
    { title: "Grout gaps in bathroom flooring", raisedBy: "Quality Team" },
    { title: "Hollow sound in floor tiles", raisedBy: "Project Engineer" },
    { title: "Skirting not aligned with wall", raisedBy: "Supervisor" },
    { title: "Wrong tile batch used in flat", raisedBy: "Quality Team" },
  ],
  Electricals: [
    { title: "Exposed wiring near lift shaft", raisedBy: "Safety Team" },
    { title: "DB box not earthed", raisedBy: "Project Engineer" },
    { title: "Conduit damaged during plastering", raisedBy: "Supervisor" },
    { title: "Switch board height not as per drawing", raisedBy: "Quality Team" },
    { title: "Loose connection in common area lights", raisedBy: "Project Engineer" },
    { title: "Wrong wire gauge used for AC points", raisedBy: "Quality Team" },
  ],
  "Interior & Services": [
    { title: "Plumbing pressure test failed", raisedBy: "Quality Team" },
    { title: "False ceiling sagging", raisedBy: "Project Engineer" },
    { title: "Paint shade mismatch in corridor", raisedBy: "Supervisor" },
    { title: "Drain slope incorrect in balcony", raisedBy: "Quality Team" },
    { title: "Door frame out of plumb", raisedBy: "Supervisor" },
    { title: "Fire sprinkler line leaking", raisedBy: "Safety Team" },
  ],
  Handover: [
    { title: "Snag list pending for flats", raisedBy: "Project Engineer" },
    { title: "Fire NOC documents incomplete", raisedBy: "Safety Team" },
    { title: "Final cleaning pending", raisedBy: "Supervisor" },
    { title: "Lift certification awaited", raisedBy: "Safety Team" },
    { title: "Window glass scratches found", raisedBy: "Quality Team" },
    { title: "Meter connection pending", raisedBy: "Project Engineer" },
  ],
};

const safetyTemplates: Template[] = [
  { title: "Safety railing missing at staircase", raisedBy: "Safety Team" },
  { title: "Workers without helmets on scaffold", raisedBy: "Safety Team" },
];

const contractors: Record<string, string[]> = {
  RCC: ["ABC Infra", "Shree Constructions"],
  "Floor Finishing": ["XYZ Build", "Royal Tiles & Co."],
  Electricals: ["Patil Electricals", "PowerLine Services"],
  "Interior & Services": ["Modern Interiors", "Sai Plumbing Works"],
  Handover: ["CleanPro Facility", "ABC Infra"],
};

// Per project: in-progress (total 48), resolved (awaiting approval)
const inProgressCount: Record<string, number> = {
  riverside: 10, skyline: 9, "green-valley": 1, sunrise: 3, lakeview: 6, orchid: 4,
  "metro-plaza": 5, "palm-grove": 4, "silver-oak": 2, crystal: 1, emerald: 2, horizon: 1,
};
const TOTAL_CLOSED = 316;

// Seeded random (har build par same data)
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function pick<T>(r: () => number, list: T[]): T {
  return list[Math.floor(r() * list.length)];
}

// Open issues ki priorities: exactly 8 / 22 / 24 / 10
function openPriorityPool(): Priority[] {
  const pool: Priority[] = [
    ...Array<Priority>(8).fill("critical"),
    ...Array<Priority>(22).fill("high"),
    ...Array<Priority>(24).fill("medium"),
    ...Array<Priority>(10).fill("low"),
  ];
  const r = seeded(7);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

function randomPriority(r: () => number): Priority {
  const x = r();
  return x < 0.08 ? "critical" : x < 0.4 ? "high" : x < 0.8 ? "medium" : "low";
}

function buildIssues(): Issue[] {
  const all: Issue[] = [];
  const pool = openPriorityPool();
  const totalSites = projects.reduce((s, p) => s + p.sites, 0);
  let seq = 1001;
  let closedLeft = TOTAL_CLOSED;

  projects.forEach((p, pi) => {
    const r = seeded(pi + 11);
    const current = STAGES.findIndex((s) => s.name === p.stage);
    const projectAge = Math.max(daysBetween(p.startDate, DATA_AS_OF), 30);

    function make(status: IssueStatus, priority: Priority, daysAgo: number, stageIdx: number): Issue {
      const stage = STAGES[stageIdx].name;
      const t = r() < 0.1 ? pick(r, safetyTemplates) : pick(r, templates[stage]);
      const raisedOn = addDays(DATA_AS_OF, -daysAgo);
      const fixDays = 1 + Math.floor(r() * 4);
      const issue: Issue = {
        id: `IR-${seq++}`,
        projectId: p.id,
        projectName: p.name,
        title: t.title,
        stage,
        location: `Block ${"ABCD"[Math.floor(r() * Math.min(p.sites, 4))]}, ${ordinal(1 + Math.floor(r() * 12))} floor`,
        priority,
        status,
        assignedTo: pick(r, contractors[stage]),
        raisedBy: t.raisedBy,
        raisedOn,
      };
      if (status === "resolved" || status === "closed") issue.resolvedOn = addDays(raisedOn, fixDays);
      if (status === "closed") issue.closedOn = addDays(raisedOn, fixDays + 1);
      return issue;
    }

    const recentStage = () => (current > 0 && r() < 0.2 ? current - 1 : current);

    // Open: critical wale 3+ din purane (dashboard alert se match)
    for (let i = 0; i < p.openIssues; i++) {
      const priority = pool.shift()!;
      const daysAgo = priority === "critical" ? 4 + Math.floor(r() * 9) : Math.floor(r() * 10);
      all.push(make("open", priority, daysAgo, recentStage()));
    }
    for (let i = 0; i < inProgressCount[p.id]; i++) {
      all.push(make("in-progress", randomPriority(r), 2 + Math.floor(r() * 15), recentStage()));
    }
    for (let i = 0; i < 2; i++) {
      all.push(make("resolved", randomPriority(r), 3 + Math.floor(r() * 8), current));
    }
    // Closed: sites ke hisaab se baante, kul 316
    const closed = pi === projects.length - 1 ? closedLeft : Math.round((TOTAL_CLOSED * p.sites) / totalSites);
    closedLeft -= closed;
    for (let i = 0; i < closed; i++) {
      const daysAgo = 12 + Math.floor(r() * (projectAge - 12));
      all.push(make("closed", randomPriority(r), daysAgo, Math.floor(r() * (current + 1))));
    }
  });

  return all;
}

export const issues: Issue[] = buildIssues();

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

