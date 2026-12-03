"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, MapPin, SearchX, ShieldCheck } from "lucide-react";
import type { Checklist, ChecklistStatus } from "@/types";
import { checklistStatusMeta } from "@/lib/health";
import { daysAgoText } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { ChecklistDrawer } from "./checklist-drawer";

type TypeFilter = "all" | Checklist["type"];
const statuses = Object.keys(checklistStatusMeta) as ChecklistStatus[];
const statusOrder: Record<ChecklistStatus, number> = { pending: 0, rejected: 1, "in-progress": 2, approved: 3 };

// Checklists: status tiles + safety/quality toggle + cards + drawer.
// Project tab aur Step 7 ke Safety & Quality page dono mein reuse hoga.
// projectOptions diya ho to project filter dropdown bhi dikhta hai (global page).
export function ChecklistBoard({
  checklists,
  showProject = false,
  projectOptions,
}: {
  checklists: Checklist[];
  showProject?: boolean;
  projectOptions?: { id: string; name: string }[];
}) {
  const [type, setType] = useState<TypeFilter>("all");
  const [project, setProject] = useState("all");
  const [status, setStatus] = useState<ChecklistStatus | null>(null);
  const [selected, setSelected] = useState<Checklist | null>(null);

  const byType = useMemo(
    () => checklists.filter((c) => (type === "all" || c.type === type) && (project === "all" || c.projectId === project)),
    [checklists, type, project],
  );
  const visible = useMemo(
    () =>
      byType
        .filter((c) => !status || c.status === status)
        .sort((a, b) => statusOrder[a.status] - statusOrder[b.status] || b.submittedOn.localeCompare(a.submittedOn)),
    [byType, status],
  );

  return (
    <div className="space-y-4">
      {/* Status tiles (filter) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {statuses.map((s) => {
          const meta = checklistStatusMeta[s];
          const active = status === s;
          return (
            <button
              key={s}
              onClick={() => setStatus(active ? null : s)}
              className={cn(
                "rounded-xl border bg-surface p-3 text-left transition-colors",
                active ? "border-primary ring-1 ring-primary" : "border-border hover:border-muted",
              )}
            >
              <p className="text-xs text-muted">{meta.label}</p>
              <p className={cn("mt-1 text-2xl font-semibold", meta.tile)}>{byType.filter((c) => c.status === s).length}</p>
            </button>
          );
        })}
      </div>

      {/* Type toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex rounded-lg border border-border bg-surface p-0.5">
          {(["all", "safety", "quality"] as TypeFilter[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                type === t ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground",
              )}
            >
              {t === "safety" && <ShieldCheck size={15} />}
              {t === "quality" && <ClipboardCheck size={15} />}
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {status && (
            <button onClick={() => setStatus(null)} className="text-xs font-medium text-primary hover:underline">
              Clear status filter
            </button>
          )}
          {projectOptions && (
            <select
              value={project}
              onChange={(e) => setProject(e.target.value)}
              aria-label="Filter by project"
              className="h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            >
              <option value="all">All projects</option>
              {projectOptions.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Cards */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface py-12 text-center">
          <SearchX size={26} className="text-muted" />
          <p className="mt-3 font-medium">No checklists here</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => {
            const meta = checklistStatusMeta[c.status];
            const done = c.items.filter((i) => i.result !== "pending").length;
            const failed = c.items.some((i) => i.result === "not-ok");
            const Icon = c.type === "safety" ? ShieldCheck : ClipboardCheck;
            return (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className="flex flex-col rounded-2xl border border-border bg-surface p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      c.type === "safety" ? "bg-danger/10 text-danger" : "bg-info/10 text-info",
                    )}
                  >
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
                      <MapPin size={11} className="shrink-0" />
                      {showProject && `${c.projectName} · `}
                      {c.location}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={cn("h-full rounded-full", failed ? "bg-danger" : "bg-success")}
                      style={{ width: `${(done / c.items.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium">
                    {done}/{c.items.length}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", meta.badge)}>{meta.label}</span>
                  <span className="truncate text-xs text-muted">
                    {c.submittedBy.split(" ")[0]} · {daysAgoText(c.submittedOn)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selected && <ChecklistDrawer checklist={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
