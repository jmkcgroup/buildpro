// Dummy data for project detail. Mostly from the project's current stage/dates
// calculated, so that separate data for 12 projects need not be written.
import type { Issue, Project, ProjectStage, StageActivity, StageApproval, TeamMember } from "@/types";
import { addDays, DATA_AS_OF, daysBetween, isoToMs, msToIso, STAGES } from "@/lib/stages";
import { projects } from "./projects";
import { getIssuesByProject } from "./issues";
import { pendingChecklistCount } from "./checklists";
import { presentCount } from "./workforce";

const stageActivities: Record<string, string[]> = {
  RCC: ["Excavation & footing", "Columns", "Beams", "Slabs", "Curing"],
  "Floor Finishing": ["Screeding", "Tiling", "Grouting & levelling", "Skirting", "Polishing"],
  Electricals: ["Conduit laying", "Wiring", "DB installation", "Earthing", "Testing"],
  "Interior & Services": ["Plumbing", "False ceiling", "Painting", "Fixtures", "Fire safety"],
  Handover: ["Snag list", "Final cleaning", "Documentation & NOC", "Client walkthrough", "Key handover"],
};

// How many days behind the current stage of delayed/at-risk projects is (dummy)
const behindDays = { delayed: 18, "at-risk": 7 } as const;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

// Stage boundaries on the project timeline (0 = start, 1 = target).
// The current stage window is set so that "today" falls inside that stage
// falls on as many parts as the stage has completed (stageProgress).
// Earlier stages are spread equally before it, and later stages after it.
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

// Split the stage window equally across activities to get each step's start/end date.
// Reason for the step that is still pending (stage in progress): an open issue first, otherwise a delay.
function stageActivityList(
  p: Project,
  names: string[],
  doneCount: number,
  status: ProjectStage["status"],
  from: string,
  to: string,
  stageIssues: Issue[],
): StageActivity[] {
  const total = Math.max(daysBetween(from, to), names.length);
  const cut = (k: number) => Math.round((total * k) / names.length);
  return names.map((name, k) => {
    const start = addDays(from, cut(k) + (k > 0 ? 1 : 0));
    const end = addDays(from, Math.max(cut(k + 1), cut(k) + (k > 0 ? 1 : 0)));
    const a: StageActivity = { name, done: k < doneCount, start, end };
    if (status === "in-progress" && k === doneCount) {
      if (stageIssues.length) a.reason = `Issue ${stageIssues[0].id}: ${stageIssues[0].title}`;
      else if (p.health === "delayed") a.reason = "Material delivery delayed";
      else if (p.health === "at-risk") a.reason = "Waiting for contractor manpower";
    }
    return a;
  });
}

// Approval chain: Supervisor -> Jr Engineer -> Sr Engineer -> Asst PM -> PM.
// Approvals in proportion to the stage progress; if an issue is open on the stage then
// the next approver rejects and raises an issue; the rest stay pending.
function stageApprovals(
  p: Project,
  status: ProjectStage["status"],
  progress: number,
  plannedEnd: string,
  stageIssues: Issue[],
): StageApproval[] {
  const i = Math.max(projects.findIndex((x) => x.id === p.id), 0);
  const chain = [
    { role: "Supervisor", name: supervisors[i % supervisors.length] },
    { role: "Junior Engineer", name: engineers[i % engineers.length] },
    { role: "Senior Engineer", name: engineers[(i + 1) % engineers.length] },
    { role: "Assistant Project Manager", name: managers2[i % managers2.length] },
    { role: "Project Manager", name: p.manager },
  ];
  const approved = status === "completed" ? 5 : status === "pending" ? 0 : Math.min(Math.floor(progress / 25), 4);
  const rejectAt = status === "in-progress" && stageIssues.length ? approved : -1;
  return chain.map((c, k) => {
    if (k < approved) return { ...c, status: "approved", date: status === "completed" ? addDays(plannedEnd, k - 4) : addDays(DATA_AS_OF, k - approved) };
    if (k === rejectAt) return { ...c, status: "rejected", date: DATA_AS_OF, note: `Issue ${stageIssues[0].id}: ${stageIssues[0].title}` };
    return { ...c, status: "pending" };
  });
}

// 5 stages: those before current are completed, current is in-progress, those after are pending.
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
    const plannedStart = date(b[i]);
    const plannedEnd = date(b[i + 1]);
    const stageIssues = getIssuesByProject(p.id).filter(
      (x) => x.stage === s.name && (x.status === "open" || x.status === "in-progress"),
    );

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
      plannedStart,
      plannedEnd,
      startFraction: b[i],
      endFraction: b[i + 1],
      activities: stageActivityList(p, names, doneCount, status, plannedStart, plannedEnd, stageIssues),
      approvals: stageApprovals(p, status, progress, plannedEnd, stageIssues),
      issues: stageIssues.map((x) => ({ id: x.id, title: x.title })),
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
// 2nd project manager handling the upper floors (used in floor zones)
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
