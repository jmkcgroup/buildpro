"use client";

import { useState } from "react";
import { AlertTriangle, ArrowLeft, Building2, Handshake, HardHat, IndianRupee, Phone, Star, Users } from "lucide-react";
import type { Checklist, Issue, Project, Worker } from "@/types";
import { FlowPanel } from "@/components/flow-panel";
import { IssueList } from "@/components/issues/issue-list";
import { ChecklistBoard } from "@/components/checklists/checklist-board";
import { Card, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { issues } from "@/data/issues";
import { getAssignmentsByProject } from "@/data/contractors";
import { useContractorLookup } from "@/lib/masters";
import { cn } from "@/lib/utils";
import { updateSiteItem, useEditMode, useSiteItems } from "@/lib/site-store";
import { AddButton, EditList, ItemActions } from "./add-menu";
import { BlockZones, COMPLETED, StageSteps, stageIndex, useBlockStatus, useSiteBlocks, useSiteTeam, ZoneStageSummary } from "./block-zones";
import { stageTint } from "@/lib/stages";

const pill = (ok: boolean, okText: string, badText: string) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
    {ok ? okText : badText}
  </span>
);

// 1. In-house team
export function SiteTeam({ project }: { project: Project }) {
  const team = useSiteTeam(project);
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
            <span className="flex items-center gap-2">
              {pill(true, "On site", "Off")}
              <ItemActions project={project} kind="team" item={m} />
            </span>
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
              <span className="flex items-center gap-2">
                {pill(!a.behindSchedule, "On schedule", "Behind")}
                <ItemActions project={project} kind="contractors" item={a} />
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// 3. Blocks / items
export function SiteBlocks({ project }: { project: Project }) {
  const items = useSiteBlocks(project);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((it) => it.id === openId);
  if (open) return <BlockDetail project={project} block={open} onBack={() => setOpenId(null)} />;
  return (
    <Card>
      <CardTitle title={`Blocks & Work (${items.length})`} action={<AddButton project={project} kind="blocks" />} />
      <div className="grid items-start gap-3 sm:grid-cols-2">
        {items.map((it) => <BlockCard key={it.id} project={project} block={it} onOpen={() => setOpenId(it.id)} />)}
      </div>
    </Card>
  );
}

// Block card: stage/progress from zones (if any), plus floors · zones
function BlockCard({ project, block, onOpen }: { project: Project; block: Block; onOpen: () => void }) {
  const { stages, stage, progress, zones } = useBlockStatus(project, block);
  return (
    <div onClick={onOpen} className="cursor-pointer rounded-xl border border-border p-4 transition hover:border-primary/50">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{block.name}</p>
        <span className="flex items-center gap-1 text-xs text-muted">
          {block.type}
          <ItemActions project={project} kind="blocks" item={block} />
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        Stage: {stage}
        {block.floors ? ` · ${block.floors} floors · ${zones.length} zones` : ""}
      </p>
      <StageSteps stages={stages} current={stage} />
      <div className="mt-2 h-1.5 rounded-full bg-surface-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>{progress}% done</span>
        <span>{block.workers} workers · {block.issues} open issues</span>
      </div>
    </div>
  );
}

type Block = { id: string; name: string; type: string; floors?: number; stages?: string[]; stage: string; progress: number; workers: number; issues: number };

// Block card click → full site-style detail: header + facts, stages, team, contractors, workforce, issues
function BlockDetail({ project, block, onBack }: { project: Project; block: Block; onBack: () => void }) {
  const getContractor = useContractorLookup();
  const team = useSiteTeam(project);
  const siteIssues = useSiteItems("issues", project.id, issues.filter((i) => i.projectId === project.id));
  const { stages, stage, progress, zones, fromZones } = useBlockStatus(project, block);

  // Workers are not tied to a block in the backend: the site's workers for today are split equally
  const workers = useSiteItems<Worker>("workforce", project.id, []);
  const blocks = useSiteItems<{ id: string }>("blocks", project.id, []);
  const k = blocks.findIndex((s) => s.id === block.id);
  const crew = k < 0 ? [] : workers.filter((w) => w.projectId === project.id && w.status !== "absent").filter((_, i) => i % blocks.length === k);
  const byContractor = Object.entries(Object.groupBy(crew, (w) => w.contractorId));
  const bySkill = Object.entries(Object.groupBy(crew, (w) => w.skill));
  const blockIssues = siteIssues.filter((i) => i.location === block.name || i.location.startsWith(`${block.name},`));
  const openIssues = blockIssues.filter((i) => i.status === "open").length;

  const facts = [
    { icon: Building2, label: "Floors", value: block.floors || "-" },
    { icon: HardHat, label: "Workers today", value: crew.length },
    { icon: Users, label: "In-house team", value: team.length },
    { icon: Handshake, label: "Contractors", value: byContractor.length },
    { icon: IndianRupee, label: "Budget", value: `₹${(project.budgetCr / Math.max(blocks.length, 1)).toFixed(1)} Cr` },
    { icon: AlertTriangle, label: "Open issues", value: openIssues },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <button onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground">
          <ArrowLeft size={14} /> All blocks
        </button>
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{block.name}</h2>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted">{block.type}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{project.name} · Stage: {stage}</p>
            <StageSteps stages={stages} current={stage} />
          </div>
          <div className="text-primary"><ProgressRing value={progress} size={64} /></div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-3 xl:grid-cols-6">
          {facts.map((f) => (
            <div key={f.label} className="flex gap-2.5">
              <f.icon size={16} className="mt-0.5 shrink-0 text-muted" />
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-muted">{f.label}</dt>
                <dd className="text-sm font-medium">{f.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <BlockZones project={project} block={block} issues={blockIssues} crew={crew} />

        <Card>
          <CardTitle title="Stages" />
          {/* If zones exist the stage runs from zones; otherwise (tank, road...) the block itself is marked done */}
          {fromZones ? (
            <ZoneStageSummary stages={stages} zones={zones} />
          ) : (
            <StageDetail
              stages={stages}
              current={block.stage}
              onMove={(at) =>
                confirm(`Change the stage of ${block.name}? This is saved for everyone.`) &&
                updateSiteItem("blocks", project.id, {
                  ...block,
                  stage: at >= stages.length ? COMPLETED : stages[at],
                  progress: Math.round((at / stages.length) * 100),
                })
              }
            />
          )}
        </Card>

        <Card>
          <CardTitle title={`In-house Team (${team.length})`} />
          <div className="divide-y divide-border">
            {team.map((m) => (
              <div key={m.id} className="flex justify-between py-2 text-sm">
                <span className="font-medium">{m.name}</span>
                <span className="text-xs text-muted">{m.role}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle title={`Contractors (${byContractor.length})`} />
          <div className="divide-y divide-border">
            {byContractor.map(([id, list]) => {
              const c = getContractor(id);
              return (
                <div key={id} className="flex justify-between py-2 text-sm">
                  <span>
                    <span className="block font-medium">{c.name}</span>
                    <span className="text-xs text-muted">{c.trade} · {c.phone}</span>
                  </span>
                  <span className="text-xs text-muted">{list?.length} workers</span>
                </div>
              );
            })}
            {byContractor.length === 0 && <p className="text-sm text-muted">No contractor on this block yet.</p>}
          </div>
        </Card>

        <Card>
          <CardTitle title={`Workforce today (${crew.length})`} />
          <div className="grid grid-cols-3 gap-2 text-center">
            {bySkill.map(([skill, list]) => (
              <div key={skill} className="rounded-xl bg-surface-muted p-3">
                <p className="text-lg font-semibold">{list?.length}</p>
                <p className="text-[11px] text-muted">{skill}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Wages today: ₹{crew.reduce((s, w) => s + w.wage, 0).toLocaleString("en-IN")}</p>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle title={`Issues (${blockIssues.length})`} />
          <div className="divide-y divide-border">
            {blockIssues.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm" style={stageTint(i.stage)}>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{i.title}</span>
                  <span className="text-xs text-muted">{i.id} · {i.location} · {i.assignedTo}</span>
                </span>
                {pill(i.status !== "open", i.status, "open")}
              </div>
            ))}
            {blockIssues.length === 0 && <p className="text-sm text-muted">No issues on this block.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

// When the card opens: how many stages are done, "Mark done" for the current one, "Undo" for the last done one in case of a mistake
function StageDetail({ stages, current, onMove }: { stages: string[]; current: string; onMove: (at: number) => void }) {
  const at = stageIndex(stages, current);
  const btn = "rounded-md px-2 py-0.5 text-[11px] font-semibold";
  return (
    <div className="mt-3 border-t border-border pt-3" onClick={(e) => e.stopPropagation()}>
      <p className="mb-2 text-xs font-semibold">{at} of {stages.length} stages done</p>
      <ol className="space-y-1.5">
        {stages.map((s, i) => {
          const status = i < at ? "Done" : i === at ? "In progress" : "Pending";
          return (
            <li key={s} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full", i < at ? "bg-success" : i === at ? "bg-primary" : "bg-border")} />
                {i + 1}. {s}
              </span>
              <span className="flex items-center gap-2">
                <span className={cn("font-medium", i < at ? "text-success" : i === at ? "text-primary" : "text-muted")}>{status}</span>
                {i === at && <button className={cn(btn, "bg-primary text-white")} onClick={() => onMove(at + 1)}>Mark done</button>}
                {i === at - 1 && <button className={cn(btn, "bg-surface-muted text-muted")} onClick={() => onMove(at - 1)}>Undo</button>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// 4 + 5. Issues / Checklist tab: dummy + newly added, Add button on top
export function SiteIssues({ project, issues }: { project: Project; issues: Issue[] }) {
  const list = useSiteItems<Issue>("issues", project.id, issues);
  const editMode = useEditMode();
  return (
    <div className="space-y-3">
      {editMode ? (
        <EditList project={project} kind="issues" items={list} label={(i) => `${i.id} · ${i.title} · ${i.priority}`} />
      ) : (
        <>
          <FlowPanel roles={["Super Admin"]} inline site={project.name} />
          <IssueList issues={issues} />
        </>
      )}
    </div>
  );
}

export function SiteChecklists({ project, checklists }: { project: Project; checklists: Checklist[] }) {
  const list = useSiteItems("checklist", project.id, checklists);
  const editMode = useEditMode();
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><AddButton project={project} kind="checklist" /></div>
      {editMode ? (
        <EditList project={project} kind="checklist" items={list} label={(c) => `${c.title} · ${c.type} · ${c.location}`} />
      ) : (
        <ChecklistBoard checklists={list} />
      )}
    </div>
  );
}
