"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, List, Search, SearchX } from "lucide-react";
import { projects } from "@/data/projects";
import { healthMeta } from "@/lib/health";
import { STAGES } from "@/lib/stages";
import { cn } from "@/lib/utils";
import type { Health } from "@/types";
import { buttonStyles } from "@/components/ui/button";
import { ProjectCard } from "./project-card";
import { ProjectsTable, type Sort, type SortKey } from "./projects-table";

const sortOptions: { value: string; label: string }[] = [
  { value: "progress-desc", label: "Progress: high to low" },
  { value: "progress-asc", label: "Progress: low to high" },
  { value: "targetDate-asc", label: "Target date: soonest" },
  { value: "targetDate-desc", label: "Target date: latest" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
];

const selectClass =
  "h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

export function ProjectsBrowser() {
  const [query, setQuery] = useState("");
  const [health, setHealth] = useState<Health | "all">("all");
  const [stage, setStage] = useState("all");
  const [sort, setSort] = useState<Sort>({ key: "progress", dir: "desc" });
  const [view, setView] = useState<"grid" | "table">("grid");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter(
      (p) =>
        (health === "all" || p.health === health) &&
        (stage === "all" || p.stage === stage) &&
        (!q || p.name.toLowerCase().includes(q) || p.area.toLowerCase().includes(q)),
    );
    const dir = sort.dir === "asc" ? 1 : -1;
    return list.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      return (typeof av === "number" ? av - (bv as number) : String(av).localeCompare(String(bv))) * dir;
    });
  }, [query, health, stage, sort]);

  function toggleSort(key: SortKey) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));
  }

  function clearFilters() {
    setQuery("");
    setHealth("all");
    setStage("all");
  }

  const summary: { key: Health | "all"; label: string; count: number; dot?: string }[] = [
    { key: "all", label: "All projects", count: projects.length },
    ...(Object.keys(healthMeta) as Health[]).map((h) => ({
      key: h,
      label: healthMeta[h].label,
      count: projects.filter((p) => p.health === h).length,
      dot: healthMeta[h].color,
    })),
  ];

  return (
    <div className="space-y-5">
      {/* Summary strip: health filter */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summary.map((s) => (
          <button
            key={s.key}
            onClick={() => setHealth(s.key)}
            className={cn(
              "rounded-xl border bg-surface p-3 text-left transition-colors",
              health === s.key ? "border-primary ring-1 ring-primary" : "border-border hover:border-muted",
            )}
          >
            <p className="flex items-center gap-1.5 text-xs text-muted">
              {s.dot && <span className="h-2 w-2 rounded-full" style={{ background: s.dot }} />}
              {s.label}
            </p>
            <p className="mt-1 text-2xl font-semibold">{s.count}</p>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by project or area…"
            className={cn(selectClass, "w-full pl-9")}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={stage} onChange={(e) => setStage(e.target.value)} className={selectClass} aria-label="Filter by stage">
            <option value="all">All stages</option>
            {STAGES.map((s) => (
              <option key={s.name} value={s.name}>{s.name}</option>
            ))}
          </select>
          <select
            value={`${sort.key}-${sort.dir}`}
            onChange={(e) => {
              const [key, dir] = e.target.value.split("-") as [SortKey, Sort["dir"]];
              setSort({ key, dir });
            }}
            className={selectClass}
            aria-label="Sort projects"
          >
            {sortOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            {([["grid", LayoutGrid], ["table", List]] as const).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-label={`${v} view`}
                className={cn(
                  "flex h-7 w-8 items-center justify-center rounded-md transition-colors",
                  view === v ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground",
                )}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-foreground">{visible.length}</span> of {projects.length} projects
      </p>

      {/* Results */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface py-14 text-center">
          <SearchX size={28} className="text-muted" />
          <p className="mt-3 font-medium">No projects match your filters</p>
          <p className="mt-1 text-sm text-muted">Try a different search or clear the filters.</p>
          <button onClick={clearFilters} className={cn(buttonStyles("outline"), "mt-4")}>Clear filters</button>
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <ProjectsTable projects={visible} sort={sort} onSort={toggleSort} />
      )}
    </div>
  );
}
