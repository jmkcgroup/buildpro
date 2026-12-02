"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Columns3, HardHat, List, Search, SearchX } from "lucide-react";
import type { Health, Site } from "@/types";
import { healthMeta } from "@/lib/health";
import { STAGES } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { SiteDrawer } from "./site-drawer";

const selectClass =
  "h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

export function SitesBrowser({ sites }: { sites: Site[] }) {
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("all");
  const [health, setHealth] = useState<Health | "all">("all");
  const [view, setView] = useState<"board" | "list">("board");
  const [openId, setOpenId] = useState<string | null>(null);

  const projectOptions = useMemo(() => [...new Map(sites.map((s) => [s.projectId, s.projectName])).entries()], [sites]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sites.filter(
      (s) =>
        (project === "all" || s.projectId === project) &&
        (health === "all" || s.health === health) &&
        (!q || `${s.name} ${s.projectName} ${s.area}`.toLowerCase().includes(q)),
    );
  }, [sites, query, project, health]);

  const openSite = sites.find((s) => s.id === openId);

  function clearFilters() {
    setQuery("");
    setProject("all");
    setHealth("all");
  }

  return (
    <div className="space-y-5">
      {/* Stage distribution bar */}
      <div className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex h-3 overflow-hidden rounded-full bg-surface-muted">
          {STAGES.map((st) => {
            const n = visible.filter((s) => s.stage === st.name).length;
            return n ? <div key={st.name} style={{ width: `${(n / visible.length) * 100}%`, background: st.color }} title={`${st.name}: ${n}`} /> : null;
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          {STAGES.map((st) => (
            <span key={st.name} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: st.color }} />
              {st.name}
              <b className="text-foreground">{visible.filter((s) => s.stage === st.name).length}</b>
            </span>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by block, project or area…" className={cn(selectClass, "w-full pl-9")} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={project} onChange={(e) => setProject(e.target.value)} className={selectClass} aria-label="Filter by project">
            <option value="all">All projects</option>
            {projectOptions.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
          <select value={health} onChange={(e) => setHealth(e.target.value as Health | "all")} className={selectClass} aria-label="Filter by health">
            <option value="all">All health</option>
            {(Object.keys(healthMeta) as Health[]).map((h) => (
              <option key={h} value={h}>{healthMeta[h].label}</option>
            ))}
          </select>
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            {([["board", Columns3], ["list", List]] as const).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-label={`${v} view`}
                className={cn("flex h-7 w-8 items-center justify-center rounded-md transition-colors", view === v ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground")}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-foreground">{visible.length}</span> of {sites.length} sites
      </p>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface py-14 text-center">
          <SearchX size={28} className="text-muted" />
          <p className="mt-3 font-medium">No sites match your filters</p>
          <button onClick={clearFilters} className={cn(buttonStyles("outline"), "mt-4")}>Clear filters</button>
        </div>
      ) : view === "board" ? (
        <StageBoard sites={visible} onOpen={setOpenId} />
      ) : (
        <SitesTable sites={visible} onOpen={setOpenId} />
      )}

      {openSite && <SiteDrawer site={openSite} onClose={() => setOpenId(null)} />}
    </div>
  );
}

// Kanban: har stage ka ek column
function StageBoard({ sites, onOpen }: { sites: Site[]; onOpen: (id: string) => void }) {
  return (
    <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
      {STAGES.map((st) => {
        const list = sites.filter((s) => s.stage === st.name);
        const avg = list.length ? Math.round(list.reduce((a, s) => a + s.stageProgress, 0) / list.length) : 0;
        return (
          <section key={st.name} className="flex w-72 shrink-0 flex-col rounded-2xl bg-surface-muted/60 p-3">
            <header className="mb-3 border-t-4 pt-2" style={{ borderColor: st.color }}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{st.name}</h3>
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium">{list.length}</span>
              </div>
              {list.length > 0 && <p className="mt-0.5 text-xs text-muted">Avg. {avg}% of stage done</p>}
            </header>
            <div className="space-y-2.5">
              {list.length === 0 && <p className="py-6 text-center text-xs text-muted">No sites</p>}
              {list.map((s) => (
                <SiteCard key={s.id} site={s} color={st.color} onOpen={onOpen} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function SiteCard({ site, color, onOpen }: { site: Site; color: string; onOpen: (id: string) => void }) {
  const h = healthMeta[site.health];
  return (
    <button onClick={() => onOpen(site.id)} className="w-full rounded-xl border border-border bg-surface p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{site.name}</p>
          <p className="truncate text-xs text-muted">{site.projectName} · {site.area}</p>
        </div>
        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: h.color }} title={h.label} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full" style={{ width: `${site.stageProgress}%`, background: color }} />
        </div>
        <span className="text-xs font-medium tabular-nums">{site.stageProgress}%</span>
      </div>
      <div className="mt-2.5 flex gap-3 text-xs text-muted">
        <span className="flex items-center gap-1"><HardHat size={13} /> {site.workersToday}</span>
        <span className={cn("flex items-center gap-1", site.openIssues > 0 && "text-warning")}><AlertCircle size={13} /> {site.openIssues} open</span>
      </div>
    </button>
  );
}

function SitesTable({ sites, onOpen }: { sites: Site[]; onOpen: (id: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="bg-surface-muted text-left text-xs text-muted">
          <tr>
            {["Site", "Stage", "Stage progress", "Overall", "Workers today", "Open issues", "Health"].map((h) => (
              <th key={h} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sites.map((s) => {
            const color = s.stages.find((x) => x.name === s.stage)?.color;
            const h = healthMeta[s.health];
            return (
              <tr key={s.id} onClick={() => onOpen(s.id)} className="cursor-pointer hover:bg-surface-muted/60">
                <td className="px-4 py-3">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted">{s.projectName}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{s.stage}</span>
                </td>
                <td className="px-4 py-3 tabular-nums">{s.stageProgress}%</td>
                <td className="px-4 py-3 tabular-nums">{s.progress}%</td>
                <td className="px-4 py-3 tabular-nums">{s.workersToday}</td>
                <td className="px-4 py-3 tabular-nums">{s.openIssues}</td>
                <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", h.badge)}>{h.label}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
