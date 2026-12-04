"use client";

import { Phone, Star } from "lucide-react";
import type { Checklist, Issue, Project } from "@/types";
import { IssueList } from "@/components/issues/issue-list";
import { ChecklistBoard } from "@/components/checklists/checklist-board";
import { Card, CardTitle } from "@/components/ui/card";
import { sites } from "@/data/sites";
import { getProjectTeam } from "@/data/project-details";
import { getAssignmentsByProject } from "@/data/contractors";
import { DEFAULT_STAGES, useContractorLookup } from "@/lib/masters";
import { cn } from "@/lib/utils";
import { useSiteItems } from "@/lib/site-store";
import { AddButton } from "./add-menu";

const pill = (ok: boolean, okText: string, badText: string) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
    {ok ? okText : badText}
  </span>
);

// 1. In-house team
export function SiteTeam({ project }: { project: Project }) {
  const team = useSiteItems("team", project.id, getProjectTeam(project).map((m) => ({ ...m, id: m.role })));
  return (
    <Card>
      <CardTitle title={`In-house Team (${team.length})`} action={<AddButton project={project} kind="team" />} />
      <div className="divide-y divide-border">
        {team.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-medium">{m.name}</p>
              <p className="text-xs text-muted">{m.role}</p>
            </div>
            {pill(true, "On site", "Off")}
          </div>
        ))}
      </div>
    </Card>
  );
}

// 2. Contractors
export function SiteContractors({ project }: { project: Project }) {
  const list = useSiteItems(
    "contractors",
    project.id,
    getAssignmentsByProject(project.id).map((a) => ({ id: a.contractorId, contractorId: a.contractorId, behindSchedule: a.behindSchedule })),
  );
  const getContractor = useContractorLookup();
  return (
    <Card>
      <CardTitle title={`Contractors (${list.length})`} action={<AddButton project={project} kind="contractors" />} />
      <div className="divide-y divide-border">
        {list.map((a) => {
          const c = getContractor(a.contractorId);
          return (
            <div key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium">{c.name}</p>
                <p className="flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span>Work: {c.trade}</span>
                  <span className="flex items-center gap-1"><Star size={12} /> {c.rating}</span>
                  <span className="flex items-center gap-1"><Phone size={12} /> {c.phone}</span>
                </p>
              </div>
              {pill(!a.behindSchedule, "On schedule", "Behind")}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// 3. Blocks / items
export function SiteBlocks({ project }: { project: Project }) {
  const items = useSiteItems(
    "blocks",
    project.id,
    sites
      .filter((s) => s.projectId === project.id)
      .map((s) => ({ id: s.id, name: s.name, type: "Block", stages: DEFAULT_STAGES.Block, stage: s.stage as string, progress: s.stageProgress, workers: s.workersToday, issues: s.openIssues })),
  );
  return (
    <Card>
      <CardTitle title={`Blocks & Work (${items.length})`} action={<AddButton project={project} kind="blocks" />} />
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((it) => (
          <div key={it.id} className="rounded-xl border border-border p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">{it.name}</p>
              <span className="text-xs text-muted">{it.type}</span>
            </div>
            <p className="mt-1 text-xs text-muted">Stage: {it.stage}</p>
            <StageSteps stages={it.stages ?? DEFAULT_STAGES.Block} current={it.stage} />
            <div className="mt-2 h-1.5 rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${it.progress}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>{it.progress}% done</span>
              <span>{it.workers} workers · {it.issues} open issues</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// Block ke type ki stages: pichhli done (green), current highlight, aage wali muted
function StageSteps({ stages, current }: { stages: string[]; current: string }) {
  const at = stages.indexOf(current);
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {stages.map((s, i) => (
        <span
          key={s}
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-medium",
            i < at ? "bg-success/10 text-success" : i === at ? "bg-primary text-white" : "bg-surface-muted text-muted",
          )}
        >
          {s}
        </span>
      ))}
    </div>
  );
}

// 4 + 5. Issues / Checklist tab: dummy + naye add kiye, upar Add button
export function SiteIssues({ project, issues }: { project: Project; issues: Issue[] }) {
  const list = useSiteItems("issues", project.id, issues);
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><AddButton project={project} kind="issues" /></div>
      <IssueList issues={list} />
    </div>
  );
}

export function SiteChecklists({ project, checklists }: { project: Project; checklists: Checklist[] }) {
  const list = useSiteItems("checklist", project.id, checklists);
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><AddButton project={project} kind="checklist" /></div>
      <ChecklistBoard checklists={list} />
    </div>
  );
}
