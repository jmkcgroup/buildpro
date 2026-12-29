"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Same file in every dashboard: change all copies together. Demo data, will come from the backend.
// Allotted documents live in the Super Admin app (/api/role-docs), so it must be running.
export const DOCS_API = (process.env.NEXT_PUBLIC_CEO_URL ?? "http://localhost:3000") + "/api/role-docs";
export type AllottedDoc = { id: string; site: string; role: string; title: string; note: string; change: string; rev: number; at: string; fileName: string };
export const SITE_DOCS_API = (process.env.NEXT_PUBLIC_CEO_URL ?? "http://localhost:3000") + "/api/site-docs";
export type SiteDoc = { id: string; site: string; category: string; title: string; note: string; at: string; fileName: string };
export const SITE_DOC_CATEGORIES = ["Site Graphics", "Measurements", "Maps & Layouts", "Fire Safety & Exit", "Other"];
const SEEN = "docs-seen";

// Documents of this role (checked every 10 s) + the ones not yet marked as seen
function useRoleDocs(role: string) {
  const [docs, setDocs] = useState<AllottedDoc[]>([]);
  const [seen, setSeen] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const readSeen = () => setSeen(JSON.parse(localStorage.getItem(SEEN) ?? "{}"));
    const load = () => fetch(DOCS_API, { cache: "no-store" }).then((r) => r.json())
      .then((all: AllottedDoc[]) => { setDocs(all.filter((d) => d.role === role || d.role === "all")); setFailed(false); })
      .catch(() => setFailed(true));
    readSeen();
    load();
    const timer = setInterval(load, 10000);
    window.addEventListener(SEEN, readSeen);
    return () => { clearInterval(timer); window.removeEventListener(SEEN, readSeen); };
  }, [role]);
  const unread = docs.filter((d) => seen[d.id] !== d.rev);
  const markSeen = (d: AllottedDoc) => {
    localStorage.setItem(SEEN, JSON.stringify({ ...JSON.parse(localStorage.getItem(SEEN) ?? "{}"), [d.id]: d.rev }));
    window.dispatchEvent(new Event(SEEN));
  };
  return { docs, unread, markSeen, failed };
}

// The file in the format it was uploaded in: a picture as a picture, a PDF as pages
function Preview({ url, name }: { url: string; name: string }) {
  const box = "w-full rounded-lg border border-border bg-surface-muted";
  if (/\.(png|jpe?g|webp)$/i.test(name))
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} loading="lazy" className={`${box} max-h-96 object-contain`} />;
  if (/\.pdf$/i.test(name)) return <iframe src={url} title={name} loading="lazy" className={`${box} h-96`} />;
  return <p className={`${box} p-4 text-center text-xs text-muted`}>This file type cannot be shown here. Download it to open.</p>;
}

// Red count on the "Documents" sidebar item
export function DocBadge({ role }: { role: RoleKey }) {
  const n = useRoleDocs(role).unread.length;
  if (!n) return null;
  return <span aria-label={`${n} new document updates`} className="absolute right-1 top-1 animate-pulse rounded-full bg-danger px-1.5 text-[11px] font-semibold leading-5 text-white">{n}</span>;
}

// Popup on every page until the updates are seen
export function DocNotice({ role }: { role: RoleKey }) {
  const { unread } = useRoleDocs(role);
  const path = usePathname();
  if (!unread.length || path === "/documents") return null;
  const d = unread[0];
  return (
    <Link href="/documents" role="alert" className="fixed bottom-20 right-4 z-40 max-w-xs rounded-xl border border-danger bg-surface p-3 text-sm shadow-lg md:bottom-4 print:hidden">
      <span className="font-semibold text-danger">{unread.length} document update{unread.length > 1 ? "s" : ""}</span>
      <span className="block">{d.rev > 1 ? "Changed" : "New"}: {d.title} · {d.site}</span>
      <span className="text-xs text-primary underline">Open Documents</span>
    </Link>
  );
}

function Allotted({ role }: { role: string }) {
  const { docs, unread, markSeen, failed } = useRoleDocs(role);
  return (
    <section className="mb-4 rounded-xl border border-border bg-surface p-4">
      <h2 className="mb-2 text-sm font-semibold">Allotted by Super Admin</h2>
      {failed && <p role="alert" className="text-sm text-danger">Could not load. Is the Super Admin app running?</p>}
      {!failed && !docs.length && <p className="text-sm text-muted">Nothing allotted yet.</p>}
      <ul className="divide-y divide-border">
        {docs.map((d) => {
          const fresh = unread.includes(d);
          return (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{d.title} {fresh && <span className="rounded-full bg-danger px-2 text-[11px] font-semibold text-white">{d.rev > 1 ? "UPDATED" : "NEW"}</span>}</p>
                <p className="text-xs text-muted">{d.site} · Rev {d.rev} · {new Date(d.at).toLocaleString("en-IN")} · {d.fileName}</p>
                {d.change && <p className="text-danger">Changed: {d.change}</p>}
                {d.note && <p>To do: {d.note}</p>}
              </div>
              <a href={`${DOCS_API}?file=${d.id}&rev=${d.rev}`} target="_blank" rel="noreferrer" className="rounded-lg bg-primary px-3 py-2 text-primary-foreground">View</a>
              <a href={`${DOCS_API}?file=${d.id}&rev=${d.rev}&dl=1`} download={d.fileName} className="rounded-lg border border-border px-3 py-2 hover:bg-surface-muted">Download</a>
              {fresh && <button type="button" onClick={() => markSeen(d)} className="rounded-lg bg-primary px-3 py-2 text-primary-foreground">Mark as seen</button>}
              <div className="basis-full"><Preview url={`${DOCS_API}?file=${d.id}&rev=${d.rev}`} name={d.fileName} /></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
// Site documents uploaded by the admin, one section for each category of the upload form
export function SiteDocs() {
  const [docs, setDocs] = useState<SiteDoc[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const load = () => fetch(SITE_DOCS_API, { cache: "no-store" }).then((r) => r.json()).then((d: SiteDoc[]) => { setDocs(d); setFailed(false); }).catch(() => setFailed(true));
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);
  const cats = [...new Set([...SITE_DOC_CATEGORIES, ...(docs ?? []).map((d) => d.category)])];
  return (
    <>
      {failed && <p role="alert" className="mb-4 text-sm text-danger">Could not load. Is the Super Admin app running?</p>}
      {cats.map((c, i) => {
        const list = (docs ?? []).filter((d) => d.category === c);
        return (
          <section key={c} className="mb-4 rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-2 text-sm font-semibold">{i + 1}. {c} <span className="font-normal text-muted">({list.length})</span></h2>
            {!list.length && <p className="text-sm text-muted">{docs ? "No document yet." : "Loading…"}</p>}
            <ul className="grid gap-4 lg:grid-cols-2">
              {list.map((d) => (
                <li key={d.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
                  <div>
                    <p className="font-medium">{d.title}</p>
                    <p className="text-xs text-muted">{d.site} · {new Date(d.at).toLocaleDateString("en-IN")} · {d.fileName}</p>
                    {d.note && <p>{d.note}</p>}
                  </div>
                  <Preview url={`${SITE_DOCS_API}?file=${d.id}`} name={d.fileName} />
                  <div className="flex flex-wrap gap-2">
                    <a href={`${SITE_DOCS_API}?file=${d.id}`} target="_blank" rel="noreferrer" className="rounded-lg bg-primary px-3 py-2 text-primary-foreground">View</a>
                    <a href={`${SITE_DOCS_API}?file=${d.id}&dl=1`} download={d.fileName} className="rounded-lg border border-border px-3 py-2 hover:bg-surface-muted">Download</a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}


type Plan = "master" | "route" | "safety" | "floor" | "column";
type RoleDoc = {
  role: string;
  rules: string[];
  drawing: { no: string; title: string; plan: Plan };
  work: string[];
  docs: { title: string; note: string }[];
};

const roles = {
  superadmin: {
    role: "Super Admin",
    rules: ["Upload or replace drawings and keep only the latest revision active", "Allot each site and drawing to a role", "Old revisions stay on record, never deleted"],
    drawing: { no: "AR-001 Rev B", title: "Master site layout", plan: "master" },
    work: ["Check every site has an approved layout", "Allot the layout to the Project Manager"],
    docs: [{ title: "Building plan sanction", note: "Authority approval needed before work starts" }],
  },
  pm: {
    role: "Project Manager",
    rules: ["Release a drawing to the site only after it is marked Good For Construction", "Any design change needs a new revision before work", "Review delayed stages every week"],
    drawing: { no: "AR-001 Rev B", title: "Site layout of allotted site", plan: "master" },
    work: ["Block A: finish RCC, then release flooring", "Confirm the material yard is ready before the next delivery"],
    docs: [{ title: "Work schedule", note: "Block A: RCC by 15 Jan, flooring by 28 Feb" }],
  },
  apm: {
    role: "Assistant PM",
    rules: ["Work only from the revision released by the PM", "Report a mismatch between drawing and site the same day", "Keep the site team's drawing copies updated"],
    drawing: { no: "AR-001 Rev B", title: "Site layout of allotted site", plan: "master" },
    work: ["Check Block A progress against the schedule", "Verify contractor manpower at Block A"],
    docs: [{ title: "Contractor work order", note: "XYZ Build - flooring, Block A" }],
  },
  senior: {
    role: "Senior Engineer",
    rules: ["Work only from the latest released drawing", "Report a mismatch between drawing and site the same day"],
    drawing: { no: "AR-001 Rev B", title: "Site layout of allotted site", plan: "master" },
    work: ["Check Block A work against the drawing"],
    docs: [{ title: "Work schedule", note: "Block A: RCC by 15 Jan, flooring by 28 Feb" }],
  },
  junior: {
    role: "Junior Engineer",
    rules: ["Work only from the latest released drawing", "Report a mismatch between drawing and site the same day"],
    drawing: { no: "AR-001 Rev B", title: "Site layout of allotted site", plan: "master" },
    work: ["Check Block A work against the drawing"],
    docs: [{ title: "Work schedule", note: "Block A: RCC by 15 Jan, flooring by 28 Feb" }],
  },
  quality: {
    role: "Quality Engineer",
    rules: ["Check every step against the drawing and checklist", "Do not approve if size, cover or spacing differs", "Attach a live photo with every rejection"],
    drawing: { no: "ST-104 Rev A", title: "Column C1 reinforcement detail", plan: "column" },
    work: ["Column size 300 x 450 mm", "8 bars of 16 mm, 40 mm clear cover", "Stirrups 8 mm at 150 mm spacing"],
    docs: [{ title: "Concrete cube test", note: "M25: test at 7 and 28 days" }],
  },
  safety: {
    role: "Safety Engineer",
    rules: ["No work at height without harness and permit", "Keep the emergency route and assembly point clear", "Stop work at once on any unsafe condition"],
    drawing: { no: "SF-002 Rev A", title: "Safety layout - danger zone and assembly point", plan: "safety" },
    work: ["Barricade the crane swing area", "Put edge protection on the open slab of Block A"],
    docs: [{ title: "Work at height permit", note: "Valid for one day, signed before the shift" }],
  },
  supervisor: {
    role: "Supervisor",
    rules: ["Get work done only from the latest drawing shown here", "Check each step on site before verifying it", "Do not change any size or level on your own: raise an issue"],
    drawing: { no: "AR-210 Rev C", title: "Block A typical floor - flooring layout", plan: "floor" },
    work: ["Living room: 600 x 600 tiles, start from the door line", "Toilet: 25 mm slope towards the drain", "Kitchen: finish screed level before tiling"],
    docs: [{ title: "Method of work - tiling", note: "Screed, adhesive, tile, grout; cure for 3 days" }],
  },
  contractor: {
    role: "Contractor",
    rules: ["Work only on your allotted stage and area", "Use the latest drawing; old prints are not valid", "Submit each step to the supervisor before starting the next"],
    drawing: { no: "AR-210 Rev C", title: "Block A typical floor - flooring layout", plan: "floor" },
    work: ["Living room: 600 x 600 tiles, start from the door line", "Toilet: 25 mm slope towards the drain"],
    docs: [{ title: "Work order", note: "Flooring, Block A - XYZ Build" }],
  },
  gatekeeper: {
    role: "Gatekeeper",
    rules: ["Send every vehicle only on the marked route", "Visitors go to the site office only, with a helmet", "Keep Gate 1 and the emergency route free at all times"],
    drawing: { no: "GT-001 Rev A", title: "Site map and entry routes", plan: "route" },
    work: ["Material truck: Gate 1 → Material yard (orange)", "Visitor: Gate 1 → Site office (blue)", "Ambulance / fire: Gate 2 → Block A (red)"],
    docs: [{ title: "Gate duty instruction", note: "Check challan and vehicle number before entry" }],
  },
} satisfies Record<string, RoleDoc>;

export type RoleKey = keyof typeof roles;

const card = "rounded-xl border border-border bg-surface p-4";

// siteDocs={false}: the page shows Site Documents itself (as a tab)
export function RoleDocuments({ role, siteDocs = true }: { role: RoleKey; siteDocs?: boolean }) {
  const r: RoleDoc = roles[role];
  return (
    <>
    <Allotted role={role} />
    {siteDocs && <SiteDocs />}
    <div className="mb-6 grid items-start gap-4 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-2 text-sm font-semibold">Rules for {r.role}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">{r.rules.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className={card}>
          <h2 className="mb-2 text-sm font-semibold">My documents</h2>
          {r.docs.map((d) => <p key={d.title} className="text-sm"><span className="font-medium">{d.title}</span><br /><span className="text-muted">{d.note}</span></p>)}
        </section>
    </div>
    </>
  );
}
