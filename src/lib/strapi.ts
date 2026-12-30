// Server only: the browser never talks to Strapi directly. The login token lives in an httpOnly cookie.
import { cache } from "react";
import { cookies } from "next/headers";
import type { Health, Issue, Project } from "@/types";
import { STAGES } from "@/lib/stages";

export const STRAPI_URL = process.env.STRAPI_URL ?? "http://localhost:1337";
export const TOKEN_COOKIE = "bp_superadmin";

// Used by server actions: throws a message the user can read
export async function send(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: object) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) throw new Error("Please sign in again.");
  const res = await fetch(`${STRAPI_URL}/api${path}`, {
    method, cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return {};
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) throw new Error("Please sign in again.");
  if (res.status === 403) throw new Error(`No permission in the backend for ${method} ${path.split("?")[0]}.`);
  if (!res.ok) throw new Error(json.error?.message ?? `Backend error ${res.status}`);
  return json;
}

// null = not logged in (no token, or it is no longer valid)
async function api<T>(path: string): Promise<T | null> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  const res = await fetch(`${STRAPI_URL}/api${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Backend error ${res.status} on ${path}`);
  return res.json();
}

export type Me = { username: string; fullName: string; email: string; role: string; projects: string[]; sites?: { slug: string; name: string; area: string }[] };
export const getMe = cache(() => api<Me>("/me"));

type ApiStage = { name: string; order: number; progress: number; plannedStart: string | null; plannedEnd: string | null; activities?: { name: string; done: boolean | null }[] };
type ApiProject = {
  name: string; slug: string; area: string | null; lat: number | null; lng: number | null; manager: string | null;
  budgetCr: number | null; startDate: string | null; targetDate: string | null; plan: object | null;
  blocks: { stages: ApiStage[] }[]; contractors: unknown[];
};

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const average = (list: number[]) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0);

// the same stage of every block, as one row
function stageList(stages: ApiStage[]) {
  return STAGES.flatMap(({ name }) => {
    const own = stages.filter((s) => s.name === name);
    if (!own.length) return [];
    const starts = own.flatMap((s) => s.plannedStart ?? []).sort();
    const ends = own.flatMap((s) => s.plannedEnd ?? []).sort();
    const activities = [...new Set(own.flatMap((s) => (s.activities ?? []).map((a) => a.name)))]
      .map((a) => ({ name: a, done: own.every((s) => s.activities?.find((x) => x.name === a)?.done ?? true) }));
    return [{ name, progress: average(own.map((s) => s.progress)), plannedStart: starts[0], plannedEnd: ends.at(-1), activities }];
  });
}

// Stage, progress and health are not stored: they come from the stage records
function toProject(p: ApiProject, issues: Issue[]): Project {
  const stages = p.blocks.flatMap((b) => b.stages);
  // the unfinished stage that is furthest behind
  const current = stages.filter((s) => s.progress < 100 && STAGES.some((x) => x.name === s.name)).sort((a, b) => a.order - b.order)[0];
  const late = current?.plannedEnd ? Math.round((Date.parse(today()) - Date.parse(current.plannedEnd)) / 86_400_000) : 0;
  const health: Health = late > 14 ? "delayed" : late > 0 ? "at-risk" : "on-track";
  const startDate = p.startDate ?? today();
  return {
    ...p.plan, // the rest of the New Site form (checklists, documents, materials, plan)
    id: p.slug, name: p.name, area: p.area ?? "", lat: p.lat ?? 0, lng: p.lng ?? 0, manager: p.manager ?? "",
    budgetCr: p.budgetCr ?? 0, startDate,
    targetDate: p.targetDate ?? `${Number(startDate.slice(0, 4)) + 1}${startDate.slice(4)}`,
    stage: current?.name ?? (stages.length ? "Handover" : "RCC"),
    stageProgress: current?.progress ?? (stages.length ? 100 : 0),
    stageList: stageList(stages),
    progress: average(stages.map((s) => s.progress)),
    health,
    sites: p.blocks.length,
    contractors: p.contractors.length,
    openIssues: issues.filter((i) => i.projectId === p.slug && i.status === "open").length,
  };
}

const POPULATE = "populate[blocks][populate][stages][populate][0]=activities&populate[contractors]=true";

export const getProjects = cache(async () => {
  const res = await api<{ data: ApiProject[] }>(`/projects?${POPULATE}&pagination[pageSize]=100&sort=createdAt:asc`);
  const issues = await getIssues();
  return (res?.data ?? []).map((p) => toProject(p, issues));
});

export async function getProject(slug: string) {
  return (await getProjects()).find((p) => p.id === slug);
}

type ApiProof = { file?: { url: string } | null; lat?: number | null; lng?: number | null; takenAt?: string | null } | null;
type ApiIssue = {
  code: string; title: string; category: string | null; stageName: string | null; location: string | null;
  priority: Issue["priority"] | null; state: Issue["status"] | null; manager: string | null; raisedBy: string | null;
  raisedOn: string | null; resolvedOn: string | null; closedOn: string | null; closedBy: string | null; pendingReason: string | null;
  source: string | null; step: number | null; createdAt: string;
  project: { slug: string; name: string } | null; contractor: { name: string } | null;
  log: { action: string | null; by: string | null; role: string | null; at: string | null; remark: string | null; proof: ApiProof }[] | null;
  photo: ApiProof; fixPhoto: ApiProof;
};

const day = (at: string) => new Date(at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const photo = (p: ApiProof | undefined) =>
  p?.file ? { src: p.file.url, lat: p.lat ?? undefined, lng: p.lng ?? undefined, at: p.takenAt ?? undefined } : undefined;

const ISSUE_POPULATE = "populate[project]=true&populate[contractor]=true&populate[photo][populate]=file&populate[fixPhoto][populate]=file&populate[log][populate][proof][populate]=file";

function toIssue(i: ApiIssue): Issue {
  return {
    id: i.code, title: i.title, projectId: i.project?.slug ?? "", projectName: i.project?.name ?? "No site",
    category: i.category ?? undefined, stage: i.stageName ?? "", location: i.location ?? "",
    priority: i.priority ?? "medium", status: i.state ?? "open", assignedTo: i.contractor?.name ?? "Not assigned",
    manager: i.manager ?? undefined, raisedBy: i.raisedBy ?? "", raisedOn: day(i.raisedOn ?? i.createdAt),
    resolvedOn: i.resolvedOn ? day(i.resolvedOn) : undefined, closedOn: i.closedOn ? day(i.closedOn) : undefined,
    closedBy: i.closedBy ?? undefined, pending: i.pendingReason ?? undefined,
    source: i.source ?? undefined, step: i.step ?? undefined,
    log: i.log?.length ? i.log.map((l) => ({
      text: [l.action, l.remark].filter(Boolean).join(": "), by: [l.by, l.role].filter(Boolean).join(", "),
      on: day(l.at ?? i.createdAt), photo: photo(l.proof),
    })) : undefined,
    photo: photo(i.photo), fixPhoto: photo(i.fixPhoto),
  };
}

export const getIssues = cache(async () => {
  const all: ApiIssue[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await api<{ data: ApiIssue[]; meta: { pagination: { pageCount: number } } }>(`/issues?${ISSUE_POPULATE}&sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=100`);
    if (!res) break;
    all.push(...res.data);
    pages = res.meta.pagination.pageCount;
  }
  return all.map(toIssue);
});
