"use server";

// Every read / write of masters and site data. Runs on the server with the logged-in user's token,
// so the backend decides what is allowed.
import { revalidatePath } from "next/cache";
import { getChecklists } from "@/lib/checklists";
import { getIssues, send } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = { id: string } & Record<string, any>;
export type Result = { ok: boolean; error?: string };

const enc = encodeURIComponent;
const PAGE = "pagination[pageSize]=100&sort=createdAt:asc";
const list = async (path: string): Promise<any[]> => (await send("GET", `${path}${path.includes("?") ? "&" : "?"}${PAGE}`)).data;
const create = async (path: string, data: object) => (await send("POST", path, { data })).data;
const update = async (path: string, id: string, data: object) => { await send("PUT", `${path}/${enc(id)}`, { data }); };
const remove = async (path: string, id: string) => { await send("DELETE", `${path}/${enc(id)}`); };

async function write(fn: () => Promise<unknown>): Promise<Result> {
  try {
    await fn();
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

// ---------- Masters ----------
const KINDS: Record<string, string> = {
  roles: "role", trades: "trade", skills: "skill", "issue-categories": "issue-category",
  "project-types": "project-type", "approval-types": "approval-type",
};
const str = (v: unknown) => String(v ?? "").trim();

function master(key: string) {
  if (key === "contractors") return {
    path: "/contractors", query: "/contractors",
    to: (r: Row) => ({ name: str(r.name), trade: str(r.trade), phone: str(r.phone), rating: r.rating ? Number(r.rating) : null }),
    from: (d: any) => ({ id: d.documentId, name: d.name, trade: d.trade ?? "", phone: d.phone ?? "", rating: d.rating ? String(d.rating) : "" }),
  };
  if (key === "team") return {
    path: "/team-members", query: "/team-members",
    to: (r: Row) => ({ name: str(r.name), role: str(r.role), phone: str(r.phone) }),
    from: (d: any) => ({ id: d.documentId, name: d.name, role: d.role ?? "", phone: d.phone ?? "" }),
  };
  if (key === "block-types") return {
    path: "/block-types", query: "/block-types",
    to: (r: Row) => ({ name: str(r.name), stages: r.stages ? String(r.stages).split("\n") : [] }),
    from: (d: any) => ({ id: d.documentId, name: d.name, stages: (d.stages ?? []).join("\n") }),
  };
  if (key === "materials") return {
    path: "/master-items", query: "/master-items?filters[kind][$eq]=material",
    to: (r: Row) => ({ kind: "material", name: str(r.name), unit: str(r.unit) }),
    from: (d: any) => ({ id: d.documentId, name: d.name, unit: d.unit ?? "" }),
  };
  if (key === "stock-inventory") return {
    path: "/materials", query: "/materials",
    to: (r: Row) => ({ name: str(r.name), unit: str(r.unit) }),
    from: (d: any) => ({ id: d.documentId, name: d.name, unit: d.unit ?? "", qty: String(d.stockQty ?? 0), minQty: d.minQty == null ? "" : String(d.minQty) }),
  };
  const kind = KINDS[key];
  if (!kind) throw new Error("Unknown list.");
  return {
    path: "/master-items", query: `/master-items?filters[kind][$eq]=${kind}`,
    to: (r: Row) => ({ kind, name: str(r.name) }),
    from: (d: any) => ({ id: d.documentId, name: d.name }),
  };
}

export async function getMaster(key: string): Promise<Row[]> {
  const m = master(key);
  return (await list(m.query)).map(m.from);
}

export async function saveMaster(key: string, added: Row[], changed: Row[], removed: string[]) {
  return write(async () => {
    const m = master(key);
    for (const r of added) await create(m.path, m.to(r));
    for (const r of changed) await update(m.path, r.id, m.to(r));
    for (const id of removed) await remove(m.path, id);
  });
}

// ---------- Site: blocks, floor zones, team, contractors ----------
export type ServerKind = "blocks" | "zones" | "team" | "contractors" | "issues" | "checklist" | "workforce";
const COMPLETED = "Completed";
const bySite = (slug: string) => `filters[project][slug][$eq]=${enc(slug)}`;

async function project(slug: string) {
  const [p] = await list(`/projects?filters[slug][$eq]=${enc(slug)}&populate[contractors]=true`);
  if (!p) throw new Error("Site not found.");
  return p;
}
const blocksOf = (slug: string) => list(`/blocks?${bySite(slug)}&populate[stages][populate]=activities`);
const zonesOf = (slug: string) => list(`/zones?filters[block][project][slug][$eq]=${enc(slug)}&populate[block]=true&populate[contractor]=true`);
const teamOf = (slug: string) => list(`/site-team-members?${bySite(slug)}&populate[member]=true`);
const assignmentsOf = (slug: string) => list(`/assignments?${bySite(slug)}&populate[contractor]=true`);
const inOrder = (stages: any[]) => [...stages].sort((a, b) => a.order - b.order);

// issues are known by their code (IR-1001) on the screens
const issueId = async (code: string): Promise<string> => {
  const [found] = await list(`/issues?filters[code][$eq]=${enc(code)}&fields[0]=code`);
  if (!found) throw new Error("Issue not found.");
  return found.documentId;
};

async function saveIssue(item: Row) {
  const [contractor] = await list(`/contractors?filters[name][$eq]=${enc(str(item.assignedTo))}`);
  await update("/issues", await issueId(item.id), {
    title: str(item.title), category: str(item.category), priority: item.priority, location: str(item.location),
    manager: str(item.manager), ...(contractor && { contractor: contractor.documentId }),
  });
}

const findChecklist = async (code: string) =>
  (await list(`/checklists?filters[code][$eq]=${enc(code)}&populate[points]=true`))[0];

async function saveChecklist(slug: string, item: Row) {
  const old = await findChecklist(item.id);
  // a point keeps its photo / required settings when only its result or the list changes
  const points = (item.items as { text: string; result: string }[]).map((p) => {
    const was = old?.points?.find((x: any) => x.text === p.text);
    return { text: p.text, result: p.result, needsPhoto: !!was?.needsPhoto, required: !!was?.required };
  });
  const data = { title: str(item.title), type: item.type, location: str(item.location), points };
  if (old) return update("/checklists", old.documentId, data);
  await create("/checklists", {
    ...data, code: item.id, project: (await project(slug)).documentId, stageName: str(item.stage),
    state: "pending", submittedBy: str(item.submittedBy), submittedOn: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
  });
}

const findWorker = async (code: string) => (await list(`/workers?filters[code][$eq]=${enc(code)}&fields[0]=code`))[0];
const WAGES: Record<string, number> = { Skilled: 950, "Semi-skilled": 750, Helper: 600 };

async function saveWorker(slug: string, item: Row) {
  const data = { name: str(item.name), skill: str(item.skill), contractor: item.contractorId || null };
  const old = await findWorker(item.id);
  if (old) return update("/workers", old.documentId, data);
  const dailyWage = WAGES[data.skill] ?? 600;
  const made = await create("/workers", { ...data, code: item.id, project: (await project(slug)).documentId, kyc: "pending", dailyWage });
  // added by hand = on site today
  await create("/attendances", { worker: made.documentId, date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), state: "present", inTime: "09:00:00.000", wage: dailyWage });
}

export async function getSiteItems(kind: ServerKind, slug: string): Promise<Row[]> {
  if (kind === "workforce") return (await getWorkforce()).workers.filter((w) => w.projectId === slug);
  if (kind === "checklist") return (await getChecklists()).filter((c) => c.projectId === slug);
  if (kind === "issues") return (await getIssues()).filter((i) => i.projectId === slug);
  if (kind === "blocks") {
    return (await blocksOf(slug)).map((b) => {
      const stages = inOrder(b.stages ?? []);
      const current = stages.find((s) => s.progress < 100);
      return {
        id: b.documentId, name: b.name, type: b.blockType ?? "Block", floors: b.floors ?? 0, stages: stages.map((s) => s.name),
        stage: current?.name ?? (stages.length ? COMPLETED : "Not started"),
        progress: stages.length ? Math.round(stages.reduce((n, s) => n + s.progress, 0) / stages.length) : 0,
        workers: 0, issues: 0,
      };
    });
  }
  if (kind === "zones") {
    return (await zonesOf(slug)).map((z) => ({
      id: z.documentId, blockId: z.block?.documentId ?? "", from: z.fromFloor, to: z.toFloor,
      contractorId: z.contractor?.documentId ?? "", manager: z.manager ?? "", stage: z.stageName ?? undefined,
    }));
  }
  // team rows are identified by the member's name, contractor rows by the contractor's id
  if (kind === "team") {
    const rows = (await teamOf(slug)).filter((t) => t.member).map((t) => ({ id: t.member.name as string, name: t.member.name as string, role: (t.role ?? "") as string }));
    const manager = str((await project(slug)).manager);
    return manager && !rows.some((r) => r.name === manager) ? [{ id: manager, name: manager, role: "Project Manager" }, ...rows] : rows;
  }
  const behind = new Map((await assignmentsOf(slug)).map((a) => [a.contractor?.documentId, !!a.behindSchedule]));
  return ((await project(slug)).contractors ?? []).map((c: any) => ({ id: c.documentId, contractorId: c.documentId, behindSchedule: behind.get(c.documentId) ?? false }));
}

// Stage Templates hold the stage names; these are the standard activities of the main stages
const ACTIVITIES: Record<string, string[]> = {
  RCC: ["Excavation & footing", "Columns", "Beams", "Slabs", "Curing"],
  "Floor Finishing": ["Screeding", "Tiling", "Grouting & levelling", "Skirting", "Polishing"],
  Electricals: ["Conduit laying", "Wiring", "DB installation", "Earthing", "Testing"],
  "Interior & Services": ["Plumbing", "False ceiling", "Painting", "Fixtures", "Fire safety"],
  Handover: ["Snag list", "Final cleaning", "Documentation & NOC", "Client walkthrough", "Key handover"],
};
const activitiesOf = (stage: string) => (ACTIVITIES[stage] ?? []).map((name) => ({ name, done: false }));

export type Schedule = { start: string | null; target: string | null; milestones: Record<string, string> };

// A stage ends on its milestone date; stages without one share the time up to the next milestone or the target date
function stageDates(names: string[], { start, target, milestones }: Schedule) {
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const ends = names.map((n) => (milestones[n] ? Date.parse(milestones[n]) : NaN));
  if (target && ends.length && Number.isNaN(ends[ends.length - 1])) ends[ends.length - 1] = Date.parse(target);
  let from = start ? Date.parse(start) : NaN;
  return names.map((_, i) => {
    let to = ends[i];
    if (Number.isNaN(to)) {
      const next = ends.findIndex((e, k) => k > i && !Number.isNaN(e));
      if (next > 0 && !Number.isNaN(from)) to = from + Math.max(ends[next] - from, 0) / (next - i + 1);
    }
    const dates = { plannedStart: Number.isNaN(from) ? null : day(from), plannedEnd: Number.isNaN(to) ? null : day(to) };
    from = to;
    return dates;
  });
}

async function createStages(block: string, names: string[], schedule?: Schedule) {
  const dates = schedule ? stageDates(names, schedule) : [];
  for (const [order, name] of names.entries()) await create("/stages", { name, order, progress: 0, block, activities: activitiesOf(name), ...dates[order] });
}

async function saveBlock(slug: string, item: Row, schedule?: Schedule) {
  const blocks = await blocksOf(slug);
  const old = blocks.find((b) => b.documentId === item.id);
  const data = { name: str(item.name), blockType: str(item.type), floors: Number(item.floors) || 0 };
  const names: string[] = item.stages ?? [];
  if (!old) {
    const made = await create("/blocks", { ...data, order: blocks.length, project: (await project(slug)).documentId });
    return createStages(made.documentId, names, schedule ?? (await siteSchedule(slug)));
  }
  await update("/blocks", old.documentId, data);
  const stages = inOrder(old.stages ?? []);
  // type changed: the block gets the new type's stages
  if (stages.map((s) => s.name).join("\n") !== names.join("\n")) {
    for (const s of stages) await remove("/stages", s.documentId);
    return createStages(old.documentId, names, await siteSchedule(slug));
  }
  // stage moved: earlier stages are done, later ones not started
  const at = item.stage === COMPLETED ? stages.length : Math.max(names.indexOf(item.stage), 0);
  for (const [i, s] of stages.entries()) {
    const progress = i < at ? 100 : i > at || s.progress === 100 ? 0 : s.progress;
    if (progress === s.progress) continue;
    const activities = (s.activities ?? []).map(({ name, start, end, reason }: any) => ({ name, start, end, reason, done: progress === 100 }));
    await update("/stages", s.documentId, { progress, activities });
  }
}

async function siteSchedule(slug: string): Promise<Schedule> {
  const p = await project(slug);
  return { start: p.startDate, target: p.targetDate, milestones: p.plan?.plan?.milestones ?? {} };
}

async function saveZone(slug: string, item: Row) {
  const data = {
    block: item.blockId, fromFloor: Number(item.from), toFloor: Number(item.to),
    contractor: item.contractorId || null, manager: str(item.manager), stageName: item.stage ?? null,
  };
  if ((await zonesOf(slug)).some((z) => z.documentId === item.id)) await update("/zones", item.id, data);
  else await create("/zones", data);
}

async function saveMember(slug: string, key: string, item: Row) {
  const rows = await teamOf(slug);
  const old = rows.find((t) => t.member?.name === key);
  const members = await list(`/team-members?filters[name][$eq]=${enc(str(item.name))}`);
  const member = members.find((m) => m.role === item.role) ?? members[0] ?? (await create("/team-members", { name: str(item.name), role: str(item.role) }));
  const data = { member: member.documentId, role: str(item.role) };
  if (old) await update("/site-team-members", old.documentId, data);
  else await create("/site-team-members", { ...data, project: (await project(slug)).documentId });
}

async function setContractors(slug: string, ids: string[]) {
  const p = await project(slug);
  await update("/projects", p.documentId, { contractors: ids });
  const rows = await assignmentsOf(slug);
  for (const a of rows) if (!ids.includes(a.contractor?.documentId)) await remove("/assignments", a.documentId);
  for (const id of ids) {
    if (!rows.some((a) => a.contractor?.documentId === id)) await create("/assignments", { project: p.documentId, contractor: id, behindSchedule: false });
  }
}
const contractorIds = async (slug: string): Promise<string[]> => ((await project(slug)).contractors ?? []).map((c: any) => c.documentId);

export async function saveSiteRow(kind: ServerKind, slug: string, item: Row) {
  return write(async () => {
    if (kind === "issues") return saveIssue(item);
    if (kind === "checklist") return saveChecklist(slug, item);
    if (kind === "workforce") return saveWorker(slug, item);
    if (kind === "blocks") return saveBlock(slug, item);
    if (kind === "zones") return saveZone(slug, item);
    if (kind === "team") return saveMember(slug, item.id, item);
    const ids = await contractorIds(slug);
    if (!ids.includes(item.id)) await setContractors(slug, [...ids, item.id]);
  });
}

export async function removeSiteRow(kind: ServerKind, slug: string, id: string) {
  return write(async () => {
    if (kind === "issues") return remove("/issues", await issueId(id));
    if (kind === "checklist") {
      const found = await findChecklist(id);
      if (found) await remove("/checklists", found.documentId);
      return;
    }
    if (kind === "workforce") {
      const worker = await findWorker(id);
      if (!worker) return;
      for (const a of await list(`/attendances?filters[worker][documentId][$eq]=${worker.documentId}`)) await remove("/attendances", a.documentId);
      return remove("/workers", worker.documentId);
    }
    if (kind === "zones") return remove("/zones", id);
    if (kind === "team") {
      for (const t of await teamOf(slug)) if (t.member?.name === id) await remove("/site-team-members", t.documentId);
      return;
    }
    if (kind === "contractors") return setContractors(slug, (await contractorIds(slug)).filter((c) => c !== id));
    const block = (await blocksOf(slug)).find((b) => b.documentId === id);
    if (!block) return;
    for (const z of await zonesOf(slug)) if (z.block?.documentId === id) await remove("/zones", z.documentId);
    for (const s of block.stages ?? []) await remove("/stages", s.documentId);
    await remove("/blocks", id);
  });
}

// ---------- New / edit site ----------
export type SiteInput = {
  name: string; area: string; startDate: string; targetDate: string; budgetCr: string; manager: string;
  projectType: string; extras: object; blocks: { name: string; floors: number }[];
  team: { name: string; role: string }[]; contractorIds: string[];
};

// files attached in the New Site form are uploaded before the site exists
async function linkFiles(slug: string, docs: { category: string; name: string }[]) {
  const { documentId } = await project(slug);
  for (const d of docs) {
    const rows = await list(`/role-files?filters[title][$eq]=${enc(`${d.category} - ${d.name}`)}&populate[project]=true`);
    for (const r of rows) if (!r.project) await update("/role-files", r.documentId, { project: documentId });
  }
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "site";

export async function saveSite(slug: string | null, input: SiteInput): Promise<Result & { slug?: string }> {
  let id = slug;
  const res = await write(async () => {
    if (!str(input.name)) throw new Error("Site name is required.");
    const data = {
      name: str(input.name), area: str(input.area), manager: str(input.manager), projectType: str(input.projectType),
      startDate: input.startDate || null, targetDate: input.targetDate || null,
      budgetCr: input.budgetCr ? Number(input.budgetCr) : null, plan: input.extras,
    };
    if (id) {
      const before = await siteSchedule(id);
      await update("/projects", (await project(id)).documentId, data);
      const after = await siteSchedule(id);
      // the form's dates were changed: the planned dates of the stages follow them (progress is not touched)
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        for (const b of await blocksOf(id)) {
          const stages = inOrder(b.stages ?? []);
          const dates = stageDates(stages.map((s) => s.name), after);
          for (const [i, s] of stages.entries()) await update("/stages", s.documentId, dates[i]);
        }
      }
    } else {
      const taken = new Set((await list("/projects?fields[0]=slug")).map((p) => p.slug));
      const base = slugify(data.name);
      let next = base === "new" ? "new-site" : base;
      for (let n = 2; taken.has(next); n++) next = `${base}-${n}`;
      await create("/projects", { ...data, slug: next });
      id = next;
      const [type] = await list("/block-types?filters[name][$eq]=Block");
      const schedule = await siteSchedule(next);
      // a site always has at least one block, so that it has stages
      for (const b of input.blocks.length ? input.blocks : [{ name: "Block A", floors: 0 }]) await saveBlock(next, { id: "", name: b.name, type: "Block", floors: b.floors, stages: type?.stages ?? [] }, schedule);
    }
    await setContractors(id, input.contractorIds);
    await linkFiles(id, (input.extras as { docs?: { category: string; name: string }[] }).docs ?? []);
    const wanted = new Set(input.team.map((m) => m.name));
    for (const t of await teamOf(id)) if (!wanted.has(t.member?.name)) await remove("/site-team-members", t.documentId);
    for (const m of input.team) await saveMember(id, m.name, { id: m.name, ...m });
  });
  return { ...res, slug: id ?? undefined };
}
