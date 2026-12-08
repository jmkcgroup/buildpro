"use client";

import { useMemo, useState } from "react";
import { ChevronRight, MapPin, Search, SearchX } from "lucide-react";
import type { Issue, IssueStatus, Priority } from "@/types";
import { issueStatusMeta, priorityMeta } from "@/lib/health";
import { DATA_AS_OF, daysBetween, stageColor } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { readSiteItems, useSiteTick } from "@/lib/site-store";
import { buttonStyles } from "@/components/ui/button";
import { IssueDrawer } from "./issue-drawer";

type Tab = IssueStatus | "all";
const tabs: Tab[] = ["open", "in-progress", "resolved", "closed", "all"];
const priorities = Object.keys(priorityMeta) as Priority[];
const PAGE = 25;

function ageText(issue: Issue) {
  if (issue.status === "closed" && issue.closedOn) return `Closed in ${daysBetween(issue.raisedOn, issue.closedOn)}d`;
  const d = daysBetween(issue.raisedOn, DATA_AS_OF);
  return d === 0 ? "Today" : `${d}d open`;
}

// Issues ki list: status tabs + priority filter + search + detail drawer.
// Project tab aur Step 6 ke global Issues page dono mein reuse hogi.
// projectOptions diya ho to project filter dropdown bhi dikhta hai (global page).
export function IssueList({
  issues: base,
  showProject = false,
  projectOptions,
}: {
  issues: Issue[];
  showProject?: boolean;
  projectOptions?: { id: string; name: string }[];
}) {
  // Global page (projectOptions): har site ke naye raise kiye issues bhi judte hain
  const tick = useSiteTick();
  const all = useMemo(
    () => (projectOptions && tick > 0 ? projectOptions.flatMap((p) => readSiteItems("issues", p.id, base.filter((i) => i.projectId === p.id))) : base),
    [base, projectOptions, tick],
  );
  const [project, setProject] = useState("all");
  const issues = useMemo(() => (project === "all" ? all : all.filter((i) => i.projectId === project)), [all, project]);
  const [tab, setTab] = useState<Tab>("open");
  const [priority, setPriority] = useState<Priority | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Issue | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues
      .filter(
        (i) =>
          (tab === "all" || i.status === tab) &&
          (!priority || i.priority === priority) &&
          (!q || [i.id, i.title, i.location, i.assignedTo, i.projectName].some((v) => v.toLowerCase().includes(q))),
      )
      .sort((a, b) =>
        // Open/in-progress: sabse purana pehle; baaki: sabse naya pehle
        tab === "open" || tab === "in-progress" ? a.raisedOn.localeCompare(b.raisedOn) : b.raisedOn.localeCompare(a.raisedOn),
      );
  }, [issues, tab, priority, query]);

  function count(t: Tab) {
    return t === "all" ? issues.length : issues.filter((i) => i.status === t).length;
  }

  function changeTab(t: Tab) {
    setTab(t);
    setLimit(PAGE);
  }

  return (
    <div className="space-y-4">
      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => changeTab(t)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              tab === t ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground",
            )}
          >
            {t !== "all" && <span className={cn("h-2 w-2 rounded-full", issueStatusMeta[t].dot)} />}
            {t === "all" ? "All" : issueStatusMeta[t].label}
            <span className="text-xs opacity-70">{count(t)}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search by ID, title, location or contractor…"
            className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        {projectOptions && (
          <select
            value={project}
            onChange={(e) => {
              setProject(e.target.value);
              setLimit(PAGE);
            }}
            aria-label="Filter by site"
            className="h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
          >
            <option value="all">All sites</option>
            {projectOptions.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
        <div className="flex flex-wrap gap-1.5">
          {priorities.map((p) => (
            <button
              key={p}
              onClick={() => setPriority(priority === p ? null : p)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                priority === p ? cn(priorityMeta[p].badge, "border-transparent") : "border-border text-muted hover:text-foreground",
              )}
            >
              {priorityMeta[p].label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface py-12 text-center">
          <SearchX size={26} className="text-muted" />
          <p className="mt-3 font-medium">No issues found</p>
          <p className="mt-1 text-sm text-muted">Try another status, priority or search.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <ul className="divide-y divide-border">
            {visible.slice(0, limit).map((issue) => {
              const pr = priorityMeta[issue.priority];
              const st = issueStatusMeta[issue.status];
              const overdue = issue.status === "open" && daysBetween(issue.raisedOn, DATA_AS_OF) > 3;
              return (
                <li key={issue.id} style={{ background: `${stageColor(issue.stage)}14`, boxShadow: `inset 3px 0 0 ${stageColor(issue.stage)}` }}>
                  <button
                    onClick={() => setSelected(issue)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted"
                  >
                    <span className="hidden w-16 shrink-0 font-mono text-xs text-muted sm:block">{issue.id}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{issue.title}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        {showProject && <span className="font-medium text-foreground">{issue.projectName}</span>}
                        <span className="flex items-center gap-0.5"><MapPin size={11} />{issue.location}</span>
                        <span>· {issue.stage}</span>
                        {issue.category && <span>· {issue.category}</span>}
                        <span className="hidden md:inline">· {issue.assignedTo}</span>
                      </span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", pr.badge)}>{pr.label}</span>
                    <span className={cn("hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium lg:inline", st.badge)}>{st.label}</span>
                    <span className={cn("w-20 shrink-0 text-right text-xs", overdue ? "font-medium text-danger" : "text-muted")}>
                      {ageText(issue)}
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-muted" />
                  </button>
                </li>
              );
            })}
          </ul>
          {visible.length > limit && (
            <div className="border-t border-border p-3 text-center">
              <button onClick={() => setLimit(limit + PAGE)} className={buttonStyles("outline")}>
                Show more ({visible.length - limit} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {selected && <IssueDrawer issue={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
