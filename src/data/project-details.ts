// Site detail, built only from the backend's stage records. Nothing is made up.
import type { Project, ProjectStage, StageActivity, StageApproval, TeamMember } from "@/types";
import { daysBetween, isoToMs, STAGES, todayIST } from "@/lib/stages";
import { pendingChecklistCount } from "./checklists";
import { getIssuesByProject } from "./issues";
import { presentCount } from "./workforce";

const CHAIN = ["Supervisor", "Junior Engineer", "Senior Engineer", "Assistant Project Manager", "Project Manager"];
const clamp = (v: number) => Math.min(Math.max(v, 0), 1);

export function getProjectStages(p: Project): ProjectStage[] {
  const start = isoToMs(p.startDate);
  const span = Math.max(isoToMs(p.targetDate) - start, 1);
  const today = todayIST();

  return STAGES.map((s) => {
    const own = p.stageList?.find((x) => x.name === s.name);
    const progress = own?.progress ?? 0;
    const status = progress >= 100 ? "completed" : progress > 0 || (s.name === p.stage && own) ? "in-progress" : "pending";
    const plannedStart = own?.plannedStart ?? p.startDate;
    const plannedEnd = own?.plannedEnd ?? p.targetDate;
    const stageIssues = getIssuesByProject(p.id).filter((x) => x.stage === s.name && (x.status === "open" || x.status === "in-progress"));
    const late = own?.plannedEnd && status !== "completed" ? daysBetween(own.plannedEnd, today) : 0;

    let schedule: ProjectStage["schedule"];
    if (status === "completed") schedule = { text: "Completed", tone: "success" };
    else if (late > 0) schedule = { text: `${late} days behind`, tone: late > 14 ? "danger" : "warning" };
    else if (status === "pending") schedule = { text: "Not started", tone: "muted" };
    else schedule = { text: "On schedule", tone: "success" };

    const activities: StageActivity[] = (own?.activities ?? []).map((a) => ({ name: a.name, done: a.done, start: plannedStart, end: plannedEnd }));
    const approvals: StageApproval[] = CHAIN.map((role) => ({ role, name: "—", status: "pending" }));

    return {
      name: s.name,
      color: s.color,
      status,
      progress,
      plannedStart,
      plannedEnd,
      startFraction: clamp((isoToMs(plannedStart) - start) / span),
      endFraction: clamp((isoToMs(plannedEnd) - start) / span),
      activities,
      approvals,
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

// only what the site record itself says; the rest of the team is kept on the site's Team tab
export function getProjectTeam(p: Project): TeamMember[] {
  return p.manager ? [{ name: p.manager, role: "Project Manager" }] : [];
}
