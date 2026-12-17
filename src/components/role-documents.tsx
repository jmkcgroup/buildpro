"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Same file in every dashboard: change all copies together. Demo data, will come from the backend.
// Allotted documents live in the Super Admin app (/api/role-docs), so it must be running.
export const DOCS_API = (process.env.NEXT_PUBLIC_CEO_URL ?? "http://localhost:3000") + "/api/role-docs";
export type AllottedDoc = { id: string; site: string; role: string; title: string; note: string; change: string; rev: number; at: string; fileName: string };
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
              <a href={`${DOCS_API}?file=${d.id}&rev=${d.rev}`} target="_blank" rel="noreferrer" className="rounded-lg border border-border px-3 py-2 hover:bg-surface-muted">Open</a>
              {fresh && <button type="button" onClick={() => markSeen(d)} className="rounded-lg bg-primary px-3 py-2 text-primary-foreground">Mark as seen</button>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
const SITE = "Sunrise Enclave, Wakad - Block A";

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

function Box({ x, y, w, h, label, tone = "text-muted" }: { x: number; y: number; w: number; h: number; label: string; tone?: string }) {
  return (
    <g className={tone}>
      <rect x={x} y={y} width={w} height={h} fill="currentColor" fillOpacity={0.1} stroke="currentColor" />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fill="currentColor">{label}</text>
    </g>
  );
}

function Route({ d, tone }: { d: string; tone: string }) {
  return <path d={d} className={tone} fill="none" stroke="currentColor" strokeWidth={4} strokeDasharray="9 5" />;
}

function Drawing({ plan, title }: { plan: Plan; title: string }) {
  return (
    <svg viewBox="0 0 600 340" role="img" aria-label={title} className="w-full rounded-lg border border-border bg-surface-muted text-[13px] text-foreground">
      {plan === "floor" ? (
        <>
          <Box x={40} y={30} w={300} h={180} label="Living 4.8 x 3.6 m" />
          <Box x={340} y={30} w={220} h={120} label="Kitchen 3.0 x 2.4 m" />
          <Box x={340} y={150} w={220} h={160} label="Bedroom 3.3 x 3.0 m" />
          <Box x={40} y={210} w={160} h={100} label="Toilet 2.1 x 1.5 m" tone="text-info" />
          <Box x={200} y={210} w={140} h={100} label="Passage" />
          <text x={190} y={24} textAnchor="middle" fill="currentColor">Door line ▼ start tiling here</text>
        </>
      ) : plan === "column" ? (
        <>
          <rect x={220} y={30} width={160} height={240} fill="none" stroke="currentColor" strokeWidth={2} />
          <rect x={238} y={48} width={124} height={204} rx={8} className="text-primary" fill="none" stroke="currentColor" strokeWidth={3} />
          {[252, 348].flatMap((x) => [62, 120, 180, 238].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={8} fill="currentColor" />))}
          <text x={300} y={295} textAnchor="middle" fill="currentColor">300 mm</text>
          <text x={395} y={154} fill="currentColor">450 mm</text>
          <text x={205} y={45} textAnchor="end" fill="currentColor">40 mm cover</text>
          <text x={300} y={325} textAnchor="middle" fill="currentColor">8 - 16 mm bars, 8 mm stirrups @ 150 mm c/c</text>
        </>
      ) : (
        <>
          <rect x={20} y={20} width={560} height={290} fill="none" stroke="currentColor" strokeWidth={2} />
          <Box x={230} y={50} w={180} h={110} label="Block A" tone="text-primary" />
          <Box x={440} y={50} w={120} h={110} label="Block B" />
          <Box x={40} y={40} w={140} h={80} label="Material yard" />
          <Box x={40} y={180} w={120} h={70} label="Site office" />
          <Box x={440} y={200} w={120} h={70} label="Parking" />
          <text x={300} y={330} textAnchor="middle" fill="currentColor">Gate 1 (Main)</text>
          <text x={572} y={185} textAnchor="end" fill="currentColor">Gate 2 ▶</text>
          <rect x={270} y={304} width={60} height={12} fill="currentColor" />
          <rect x={574} y={160} width={12} height={40} fill="currentColor" />
          {plan === "route" && (
            <>
              <Route d="M290 304 V190 H110 V120" tone="text-primary" />
              <Route d="M300 304 V215 H160" tone="text-info" />
              <Route d="M574 180 H320 V160" tone="text-danger" />
            </>
          )}
          {plan === "safety" && (
            <>
              <circle cx={320} cy={105} r={100} className="text-danger" fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="8 6" />
              <text x={320} y={225} textAnchor="middle" className="text-danger" fill="currentColor">Crane danger zone</text>
              <Box x={180} y={240} w={140} h={50} label="Assembly point" tone="text-success" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

const card = "rounded-xl border border-border bg-surface p-4";

export function RoleDocuments({ role }: { role: RoleKey }) {
  const r: RoleDoc = roles[role];
  return (
    <>
    <Allotted role={role} />
    <div className="mb-6 grid items-start gap-4 lg:grid-cols-3">
      <section className={`${card} lg:col-span-2`}>
        <h2 className="text-sm font-semibold">{r.drawing.title}</h2>
        <p className="mb-3 text-xs text-muted">{r.drawing.no} · {SITE} · Sample drawing</p>
        <Drawing plan={r.drawing.plan} title={r.drawing.title} />
        <h3 className="mb-1 mt-4 text-sm font-semibold">What to get done</h3>
        <ol className="list-decimal space-y-1 pl-5 text-sm">{r.work.map((w) => <li key={w}>{w}</li>)}</ol>
      </section>
      <div className="grid gap-4">
        <section className={card}>
          <h2 className="mb-2 text-sm font-semibold">Rules for {r.role}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">{r.rules.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className={card}>
          <h2 className="mb-2 text-sm font-semibold">My documents</h2>
          {r.docs.map((d) => <p key={d.title} className="text-sm"><span className="font-medium">{d.title}</span><br /><span className="text-muted">{d.note}</span></p>)}
        </section>
      </div>
    </div>
    </>
  );
}
