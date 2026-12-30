"use client";

import { useState } from "react";
import { AlertTriangle, HardHat, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import type { Issue, Project, Worker } from "@/types";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { sites } from "@/data/sites";
import { useSites } from "@/lib/use-sites";
import { getProjectTeam } from "@/data/project-details";
import { getAssignmentsByProject } from "@/data/contractors";
import { DEFAULT_STAGES, useContractorLookup } from "@/lib/masters";
import { readSiteItems, removeSiteItem, updateSiteItem, useEditMode, useSiteItems, useSiteTick } from "@/lib/site-store";
import { cn } from "@/lib/utils";
import { useSiteContractors } from "./add-menu";

// Floor zone = a part of a block's floors (e.g. 1–25), handled by one contractor + one project manager.
// Each zone runs on its own stage (different contractor = different speed).
export type Zone = { id: string; blockId: string; from: number; to: number; contractorId: string; manager: string; stage?: string };

// When all stages are done, stage = "Completed"
export const COMPLETED = "Completed";
export const stageIndex = (stages: string[], current?: string) =>
  current === COMPLETED ? stages.length : Math.max(stages.indexOf(current ?? ""), 0);
const stageAt = (stages: string[], at: number) => (at >= stages.length ? COMPLETED : stages[at]);
const pct = (stages: string[], current?: string) => (stages.length ? Math.round((stageIndex(stages, current) / stages.length) * 100) : 0);

// Dummy blocks: 12 floors, 2 zones. Lower floors (1–6) are one stage ahead, upper ones (7–12) are at the block's stage.
export const DUMMY_FLOORS = 12;
function dummyZones(project: Project): Zone[] {
  const team = getProjectTeam(project);
  const cons = getAssignmentsByProject(project.id);
  const stages = DEFAULT_STAGES.Block;
  return sites
    .filter((s) => s.projectId === project.id)
    .flatMap((s, k) =>
      [0, 1].map((z) => ({
        id: `${s.id}-z${z + 1}`, blockId: s.id, from: z * 6 + 1, to: z * 6 + 6,
        contractorId: cons[(k + z) % Math.max(cons.length, 1)]?.contractorId ?? "", manager: team[z].name,
        stage: stageAt(stages, stageIndex(stages, s.stage) + (z === 0 ? 1 : 0)),
      })),
    );
}

export function useSiteTeam(project: Project) {
  return useSiteItems("team", project.id, getProjectTeam(project).map((m) => ({ ...m, id: m.name })));
}

// Dummy blocks (from sites data) + newly added ones
const blockBase = (project: Project) =>
  sites
    .filter((s) => s.projectId === project.id)
    .map((s) => ({ id: s.id, name: s.name, type: "Block", floors: DUMMY_FLOORS, stages: DEFAULT_STAGES.Block, stage: s.stage as string, progress: s.stageProgress, workers: s.workersToday, issues: s.openIssues }));

export function useSiteBlocks(project: Project) {
  return useSiteItems("blocks", project.id, blockBase(project));
}

export function useSiteZones(project: Project) {
  return useSiteItems("zones", project.id, dummyZones(project));
}

export function useBlockZones(project: Project, blockId: string) {
  return useSiteZones(project).filter((z) => z.blockId === blockId).sort((a, b) => a.from - b.from);
}

// Zones of all sites (with block name) — for the Contractors page
export type ZoneRow = Zone & { projectId: string; projectName: string; blockName: string };
export function useAllZones(): ZoneRow[] {
  const sites = useSites();
  const tick = useSiteTick();
  if (!tick) return [];
  return sites.flatMap((x) => {
    const p = { id: x.slug, name: x.name } as Project;
    const blocks = readSiteItems("blocks", p.id, blockBase(p));
    return readSiteItems("zones", p.id, dummyZones(p)).flatMap((z) => {
      const b = blocks.find((x) => x.id === z.blockId);
      return b ? [{ ...z, projectId: p.id, projectName: p.name, blockName: b.name }] : [];
    });
  });
}

type BlockLike = { id: string; name: string; floors?: number; stages?: string[]; stage: string; progress: number };

// Block stage/progress: derived from zones if present, otherwise the block's own.
// Stage = the zone that is furthest behind (a block moves ahead only when all zones move ahead),
// progress = weighted average by floors.
export function useBlockStatus(project: Project, block: BlockLike) {
  const zones = useBlockZones(project, block.id);
  const stages = block.stages ?? DEFAULT_STAGES.Block;
  if (!block.floors || zones.length === 0) return { zones, stages, stage: block.stage, progress: block.progress, fromZones: false };
  const floors = zones.reduce((s, z) => s + z.to - z.from + 1, 0);
  const progress = Math.round(zones.reduce((s, z) => s + pct(stages, z.stage) * (z.to - z.from + 1), 0) / floors);
  const slowest = Math.min(...zones.map((z) => stageIndex(stages, z.stage)));
  return { zones, stages, stage: stageAt(stages, slowest), progress, fromZones: true };
}

// Stage chips: earlier ones done (green), current highlighted, later ones muted
export function StageSteps({ stages, current, small }: { stages: string[]; current?: string; small?: boolean }) {
  const at = stageIndex(stages, current);
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {stages.map((s, i) => (
        <span
          key={s}
          className={cn(
            "rounded-full px-2 py-0.5 font-medium",
            small ? "text-[9px]" : "text-[10px]",
            i < at ? "bg-success/10 text-success" : i === at ? "bg-primary text-white" : "bg-surface-muted text-muted",
          )}
        >
          {s}
        </span>
      ))}
    </div>
  );
}

// "Block A, 7th floor" → 7
export const floorOf = (location: string) => Number(location.match(/(\d+)\w*\s+floor/i)?.[1] ?? NaN);

// Floors not in any zone: [from, to] ranges
function gaps(zones: Zone[], floors: number): [number, number][] {
  const out: [number, number][] = [];
  let next = 1;
  for (const z of zones) {
    if (z.from > next) out.push([next, Math.min(z.from - 1, floors)]);
    next = Math.max(next, z.to + 1);
  }
  if (next <= floors) out.push([next, floors]);
  return out.filter(([a, b]) => a <= b);
}

type Form = { id?: string; from: string; to: string; contractorId: string; manager: string };

export function BlockZones({ project, block, issues, crew }: { project: Project; block: BlockLike; issues: Issue[]; crew: Worker[] }) {
  const floors = block.floors ?? 0;
  const { zones, stages } = useBlockStatus(project, block);
  const team = useSiteTeam(project);
  const contractors = useSiteContractors(project.id);
  const getContractor = useContractorLookup();
  const editMode = useEditMode();
  const [form, setForm] = useState<Form | null>(null);

  // Zone manager: roles containing "Manager" first; if none, the whole team
  const managers = team.filter((m) => /manager/i.test(m.role)).length ? team.filter((m) => /manager/i.test(m.role)) : team;
  const free = gaps(zones, floors);
  const assigned = zones.reduce((s, z) => s + Math.max(0, Math.min(z.to, floors) - z.from + 1), 0);
  const outside = zones.filter((z) => z.to > floors);
  const ats = zones.map((z) => stageIndex(stages, z.stage));
  const slowest = Math.min(...ats);
  const spread = zones.length > 1 && Math.max(...ats) > slowest;

  function openNew() {
    const [from, to] = free[0] ?? [1, floors];
    setForm({ from: String(from), to: String(to), contractorId: contractors[0]?.value ?? "", manager: managers[0]?.name ?? "" });
  }

  // Range must be valid and must not overlap another zone
  const error = (() => {
    if (!form) return "";
    const from = Number(form.from), to = Number(form.to);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) return "Enter a valid floor range";
    if (to > floors) return `This block has only ${floors} floors`;
    const clash = zones.find((z) => z.id !== form.id && from <= z.to && to >= z.from);
    if (clash) return `Overlaps floors ${clash.from}–${clash.to}`;
    if (!form.contractorId || !form.manager) return "Select contractor and project manager";
    return "";
  })();

  function save() {
    if (!form || error) return;
    const prev = zones.find((z) => z.id === form.id);
    updateSiteItem<Zone>("zones", project.id, {
      id: form.id ?? `${block.id}-${Date.now()}`, blockId: block.id,
      from: Number(form.from), to: Number(form.to), contractorId: form.contractorId, manager: form.manager,
      stage: prev?.stage ?? stages[0] ?? COMPLETED, // on edit the stage stays the same; a new zone starts at the first stage
    });
    setForm(null);
  }

  const move = (z: Zone, at: number) => updateSiteItem<Zone>("zones", project.id, { ...z, stage: stageAt(stages, at) });

  const input = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
  const btn = "rounded-md px-2 py-0.5 text-[11px] font-semibold";

  return (
    <Card className="lg:col-span-2">
      <CardTitle
        title={`Floor Zones (${zones.length})`}
        action={floors > 0 && !form && free.length > 0 && (
          <button onClick={openNew} className={buttonStyles("primary")}><Plus size={16} /> Add zone</button>
        )}
      />

      {floors === 0 ? (
        <p className="text-sm text-muted">Set total floors on this block (Edit → block) to split it into floor zones.</p>
      ) : (
        <>
          {/* Floor bar: each zone in its own share, colored by its progress; empty floors grey */}
          <div className="relative h-3 overflow-hidden rounded-full bg-surface-muted">
            {zones.map((z) => {
              const done = pct(stages, z.stage);
              return (
                <div
                  key={z.id}
                  title={`Floors ${z.from}–${z.to} · ${done}%`}
                  className="absolute inset-y-0 border-r-2 border-surface bg-primary/25"
                  style={{ left: `${((z.from - 1) / floors) * 100}%`, width: `${((Math.min(z.to, floors) - z.from + 1) / floors) * 100}%` }}
                >
                  <div className="h-full bg-primary" style={{ width: `${done}%` }} />
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            {assigned} of {floors} floors assigned
            {free.length > 0 && <span className="text-warning"> · Unassigned: {free.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(", ")}</span>}
          </p>
          {outside.length > 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
              <AlertTriangle size={12} /> Block now has {floors} floors, but {outside.map((z) => `${z.from}–${z.to}`).join(", ")} goes above it. Edit that zone.
            </p>
          )}

          <div className="mt-3 divide-y divide-border">
            {zones.map((z, idx) => {
              const c = getContractor(z.contractorId);
              const at = ats[idx];
              const open = issues.filter((i) => i.status === "open" && floorOf(i.location) >= z.from && floorOf(i.location) <= z.to).length;
              const people = crew.filter((w) => w.contractorId === z.contractorId).length;
              return (
                <div key={z.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Layers size={16} /></span>
                      <div>
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          Floors {z.from}–{z.to} <span className="font-normal text-muted">· {z.to - z.from + 1} floors</span>
                          {spread && at === slowest && <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-warning">Slowest zone</span>}
                        </p>
                        <p className="text-xs text-muted">Contractor: {c.name} ({c.trade}) · PM: {z.manager}</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-xs text-muted"><HardHat size={12} /> {people}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", open ? "bg-danger/10 text-danger" : "bg-success/10 text-success")}>
                        {open ? `${open} open issues` : "No open issues"}
                      </span>
                      {editMode && (
                        <>
                          <button onClick={() => setForm({ id: z.id, from: String(z.from), to: String(z.to), contractorId: z.contractorId, manager: z.manager })} className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-primary" aria-label="Edit"><Pencil size={14} /></button>
                          <button onClick={() => confirm("Delete this zone?") && removeSiteItem("zones", project.id, z.id)} className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-danger" aria-label="Delete"><Trash2 size={14} /></button>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Zone's own stage: "Mark done" for the current one, "Undo" in case of a mistake */}
                  <div className="mt-2 flex flex-wrap items-center gap-3 pl-12">
                    <StageSteps stages={stages} current={z.stage} small />
                    <span className="mt-2 flex items-center gap-2 text-xs">
                      <span className="font-semibold text-primary">{pct(stages, z.stage)}%</span>
                      {at < stages.length && <button className={cn(btn, "bg-primary text-white")} onClick={() => move(z, at + 1)}>Mark {stages[at]} done</button>}
                      {at > 0 && <button className={cn(btn, "bg-surface-muted text-muted")} onClick={() => move(z, at - 1)}>Undo</button>}
                    </span>
                  </div>
                </div>
              );
            })}
            {zones.length === 0 && <p className="py-3 text-sm text-muted">No zones yet. Split floors, e.g. 1–25, 26–50…</p>}
          </div>

          {form && (
            <div className="mt-3 rounded-xl border border-primary/40 p-3">
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-xs font-medium text-muted">From floor
                  <input type="number" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} className={input} />
                </label>
                <label className="text-xs font-medium text-muted">To floor
                  <input type="number" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} className={input} />
                </label>
                <label className="text-xs font-medium text-muted">Contractor
                  <select value={form.contractorId} onChange={(e) => setForm({ ...form, contractorId: e.target.value })} className={input}>
                    {contractors.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </label>
                <label className="text-xs font-medium text-muted">Project manager
                  <select value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} className={input}>
                    {managers.map((m) => <option key={m.id} value={m.name}>{m.name} · {m.role}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                {error && <span className="mr-auto text-xs text-danger">{error}</span>}
                <button onClick={() => setForm(null)} className={buttonStyles("outline")}>Cancel</button>
                <button onClick={save} disabled={!!error} className={cn(buttonStyles("primary"), "disabled:opacity-50")}>Save</button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

// If zones exist, the block's Stages card: how many zones completed work in each stage (read-only)
export function ZoneStageSummary({ stages, zones }: { stages: string[]; zones: Zone[] }) {
  return (
    <div className="mt-3 border-t border-border pt-3">
      <p className="mb-2 text-xs text-muted">Block stage follows its slowest zone. Update stages in Floor Zones.</p>
      <ol className="space-y-1.5">
        {stages.map((s, i) => {
          const done = zones.filter((z) => stageIndex(stages, z.stage) > i).length;
          const all = done === zones.length;
          return (
            <li key={s} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full", all ? "bg-success" : done ? "bg-primary" : "bg-border")} />
                {i + 1}. {s}
              </span>
              <span className={cn("font-medium", all ? "text-success" : done ? "text-primary" : "text-muted")}>{done}/{zones.length} zones done</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
