// Project detail ka dummy data. Zyada tar project ki current stage/dates se
// calculate hota hai, taaki 12 projects ka alag-alag data na likhna pade.
import type { Project, ProjectStage, TeamMember } from "@/types";
import { DATA_AS_OF, isoToMs, msToIso, STAGES } from "@/lib/stages";
import { projects } from "./projects";
import { pendingChecklistCount } from "./checklists";
import { presentCount } from "./workforce";

const stageActivities: Record<string, string[]> = {
  RCC: ["Excavation & footing", "Columns", "Beams", "Slabs", "Curing"],
  "Floor Finishing": ["Screeding", "Tiling", "Grouting & levelling", "Skirting", "Polishing"],
  Electricals: ["Conduit laying", "Wiring", "DB installation", "Earthing", "Testing"],
  "Interior & Services": ["Plumbing", "False ceiling", "Painting", "Fixtures", "Fire safety"],
  Handover: ["Snag list", "Final cleaning", "Documentation & NOC", "Client walkthrough", "Key handover"],
};

// Delayed/at-risk projects ki current stage kitne din peeche hai (dummy)
const behindDays = { delayed: 18, "at-risk": 7 } as const;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

// Stage boundaries project timeline par (0 = start, 1 = target).
// Current stage ki window aise rakhi gayi hai ki "aaj" us stage ke andar
// utne hisse par pade jitni stage poori hui hai (stageProgress).
// Pichhli stages usse pehle aur agli stages baad mein barabar baant di gayi hain.
function stageBoundaries(p: Project, c: number): number[] {
  const start = isoToMs(p.startDate);
  const t = clamp((isoToMs(DATA_AS_OF) - start) / (isoToMs(p.targetDate) - start), 0, 1);
  const sp = clamp(p.stageProgress / 100, 0.05, 0.95);
  const width = 0.2;

  let s: number, e: number;
  if (c === 0) {
    s = 0;
    e = clamp(t / sp, 0.1, 0.8);
  } else if (c === 4) {
    e = 1;
    s = clamp((t - sp) / (1 - sp), 0.2, 0.95);
  } else {
    s = clamp(t - sp * width, 0.05 * c, 0.9);
    e = clamp(s + width, s + 0.05, 1 - 0.05 * (4 - c));
  }
  const b: number[] = [];
  for (let i = 0; i <= c; i++) b.push(c === 0 ? 0 : (s * i) / c);
  for (let i = c + 1; i <= 5; i++) b.push(e + ((1 - e) * (i - c - 1)) / (4 - c || 1));
  b[5] = 1;
  return b;
}

// 5 stages: current se pehle completed, current in-progress, baad wali pending.
export function getProjectStages(p: Project): ProjectStage[] {
  const current = STAGES.findIndex((s) => s.name === p.stage);
  const start = isoToMs(p.startDate);
  const span = isoToMs(p.targetDate) - start;
  const b = stageBoundaries(p, current);
  const date = (f: number) => msToIso(start + span * f);

  return STAGES.map((s, i) => {
    const status = i < current ? "completed" : i === current ? "in-progress" : "pending";
    const progress = i < current ? 100 : i === current ? p.stageProgress : 0;
    const names = stageActivities[s.name];
    const doneCount = Math.round((progress / 100) * names.length);

    let schedule: ProjectStage["schedule"];
    if (status === "completed") schedule = { text: "Completed on time", tone: "success" };
    else if (status === "pending") schedule = { text: "Not started", tone: "muted" };
    else if (p.health === "on-track") schedule = { text: "On schedule", tone: "success" };
    else schedule = { text: `${behindDays[p.health]} days behind`, tone: p.health === "delayed" ? "danger" : "warning" };

    return {
      name: s.name,
      color: s.color,
      status,
      progress,
      plannedStart: date(b[i]),
      plannedEnd: date(b[i + 1]),
      startFraction: b[i],
      endFraction: b[i + 1],
      activities: names.map((name, k) => ({ name, done: k < doneCount })),
      schedule,
    };
  });
}

export function getProjectStats(p: Project) {
  return {
    openIssues: p.openIssues,
    checklistPending: pendingChecklistCount(p),
    workersToday: presentCount(p.id),
    contractors: p.contractors,
  };
}

const engineers = ["Rahul Pawar", "Anjali Desai", "Suresh Iyer", "Meera Nair"];
const supervisors = ["Ganesh Shinde", "Imran Shaikh", "Prakash Jadhav", "Ravi Kumar"];
const safety = ["Pooja Bhosale", "Arjun Rao", "Kavita More"];
// Upar ke floors sambhalne wala 2nd project manager (floor zones me kaam aata hai)
const managers2 = ["Vikram Joshi", "Sneha Kulkarni", "Rohit Patil"];

// [0] = main Project Manager, [1] = 2nd PM, [2] = engineer
export function getProjectTeam(p: Project): TeamMember[] {
  const i = projects.findIndex((x) => x.id === p.id);
  return [
    { name: p.manager, role: "Project Manager" },
    { name: managers2[i % managers2.length], role: "Project Manager" },
    { name: engineers[i % engineers.length], role: "Project Engineer" },
    { name: supervisors[i % supervisors.length], role: "Project Supervisor" },
    { name: safety[i % safety.length], role: "Safety Officer" },
  ];
}
