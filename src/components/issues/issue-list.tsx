"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Building2, ChevronRight, MapPin, Search, SearchX } from "lucide-react";
import type { Issue, IssueStatus, Priority } from "@/types";
import { issueBucket, issueStatusMeta, priorityMeta } from "@/lib/health";
import { DATA_AS_OF, daysBetween, stageTint } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { readSiteItems, useSiteTick } from "@/lib/site-store";
import { buttonStyles } from "@/components/ui/button";
import { IssueDrawer } from "./issue-drawer";

type Bucket = IssueStatus | "pending";
type Tab = Bucket | "all";
const tabs: Tab[] = ["open", "in-progress", "pending", "resolved", "closed", "all"];
const priorities = Object.keys(priorityMeta) as Priority[];
const PAGE = 25;

function ageText(issue: Issue) {
  if (issue.status === "closed" && issue.closedOn) return `Closed in ${daysBetween(issue.raisedOn, issue.closedOn)}d`;
  const d = daysBetween(issue.raisedOn, DATA_AS_OF);
  return d === 0 ? "Today" : `${d}d open`;
}


// Overall issue progress: how many solved, how many left, how many waiting for verification.
function IssueProgress({ issues }: { issues: Issue[] }) {
  const total = issues.length;
  const n = (s: Bucket) => issues.filter((i) => issueBucket(i) === s).length;
  const closed = n("closed"), resolved = n("resolved"), inProg = n("in-progress"), pending = n("pending"), open = n("open");
  const pct = (v: number) => (total ? (v / total) * 100 : 0);
  const solved = Math.round(pct(closed));
  const parts = [
    { label: "Open", v: open, bar: "bg-danger", text: "text-danger" },
    { label: "In progress", v: inProg, bar: "bg-warning", text: "text-warning" },
    { label: "Pending", v: pending, bar: "bg-orange-500", text: "text-orange-500" },
    { label: "Awaiting final approval", v: resolved, bar: "bg-primary", text: "text-primary" },
    { label: "Closed (solved)", v: closed, bar: "bg-success", text: "text-success" },
  ];
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold">Issue progress</p>
        <p className="text-sm text-muted"><span className="text-lg font-semibold text-foreground">{solved}%</span> solved · {closed} of {total} closed · {total - closed} remaining</p>
      </div>
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-surface-muted" role="img" aria-label={`${solved}% issues solved`}>
        {parts.map((p) => <div key={p.label} className={p.bar} style={{ width: `${pct(p.v)}%` }} />)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {parts.map((p) => (
          <div key={p.label}><p className={cn("text-lg font-semibold", p.text)}>{p.v}</p><p className="text-xs text-muted">{p.label}</p></div>
        ))}
      </div>
      {total > 0 && open + inProg + pending === 0 && (
        <p className="mt-3 rounded-lg bg-success/10 px-3 py-2 text-xs font-medium text-success">
          {resolved > 0 ? `All issues resolved - ${resolved} waiting for final approval.` : "All issues closed with final approval."}
        </p>
      )}
      <p className="mt-2 text-[11px] text-muted">Flow: Raised → Contractor fixes → Supervisor approves → Quality / Safety approves and closes</p>
    </div>
  );
}

// Issues list: status tabs + priority filter + search + detail drawer.
// Reused in both the Project tab and the Step 6 global Issues page.
// if projectOptions is given, the project filter dropdown also shows (global page).
export function IssueList({
  issues: base,
  showProject = false,
  projectOptions,
}: {
  issues: Issue[];
  showProject?: boolean;
  projectOptions?: { id: string; name: string; area?: string }[];
}) {
  // Global page (projectOptions): newly raised issues of every site are included too
  const tick = useSiteTick();
  const all = useMemo(
    () => (projectOptions && tick > 0 ? projectOptions.flatMap((p) => readSiteItems("issues", p.id, base.filter((i) => i.projectId === p.id))) : base),
    [base, projectOptions, tick],
  );
  // Global page: no site selected at first (""), so no issues are shown
  const [project, setProject] = useState("");
  const [siteQuery, setSiteQuery] = useState("");
  const issues = useMemo(() => (project ? all.filter((i) => i.projectId === project) : all), [all, project]);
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
          (tab === "all" || issueBucket(i) === tab) &&
          (!priority || i.priority === priority) &&
          (!q || [i.id, i.title, i.location, i.assignedTo, i.projectName].some((v) => v.toLowerCase().includes(q))),
      )
      .sort((a, b) =>
        // Open/in-progress: oldest first; others: newest first
        tab === "open" || tab === "in-progress" || tab === "pending" ? a.raisedOn.localeCompare(b.raisedOn) : b.raisedOn.localeCompare(a.raisedOn),
      );
  }, [issues, tab, priority, query]);

  function count(t: Tab) {
    return t === "all" ? issues.length : issues.filter((i) => issueBucket(i) === t).length;
  }

  function changeTab(t: Tab) {
    setTab(t);
    setLimit(PAGE);
  }

  // ---- Site picker (global page, before a site is selected) ----
  if (projectOptions && !project) {
    const q = siteQuery.trim().toLowerCase();
    const sites = projectOptions.filter((p) => !q || `${p.name} ${p.area ?? ""}`.toLowerCase().includes(q));
    const activeCount = (id: string) => all.filter((i) => i.projectId === id && (i.status === "open" || i.status === "in-progress")).length;
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border-2 border-primary/40 bg-primary-soft/40 p-4 shadow-sm ring-4 ring-primary/10">
          <label htmlFor="site-search" className="text-sm font-semibold text-primary">Search a site to view its issues</label>
          <div className="relative mt-2">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary" />
            <input
              id="site-search"
              autoFocus
              value={siteQuery}
              onChange={(e) => setSiteQuery(e.target.value)}
              placeholder="Type a site name or area…"
              className="h-12 w-full rounded-xl border border-primary/40 bg-surface pl-11 pr-3 text-base outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">In-house team sites · {sites.length}</p>
          {sites.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface py-12 text-center">
              <SearchX size={26} className="text-muted" />
              <p className="mt-3 font-medium">No site found</p>
              <p className="mt-1 text-sm text-muted">Try another name.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {sites.map((p) => {
                const n = activeCount(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => { setProject(p.id); setTab("open"); setLimit(PAGE); }}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left transition-colors hover:border-primary hover:bg-surface-muted"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><Building2 size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      {p.area && <span className="block truncate text-xs text-muted">{p.area}</span>}
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={cn("block text-lg font-semibold", n ? "text-warning" : "text-muted")}>{n}</span>
                      <span className="block text-[11px] text-muted">active</span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-muted" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const selectedSite = projectOptions?.find((p) => p.id === project);

  return (
    <div className="space-y-4">
      {projectOptions && (
        <div className="flex items-center gap-3">
          <button onClick={() => { setProject(""); setQuery(""); setPriority(null); }} className={buttonStyles("outline")}>
            <ArrowLeft size={14} /> All sites
          </button>
          <p className="truncate text-sm font-semibold">{selectedSite?.name}</p>
        </div>
      )}
      <IssueProgress issues={issues} />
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
              const st = issueStatusMeta[issueBucket(issue)];
              const overdue = issue.status === "open" && daysBetween(issue.raisedOn, DATA_AS_OF) > 3;
              return (
                <li key={issue.id} style={stageTint(issue.stage)}>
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
