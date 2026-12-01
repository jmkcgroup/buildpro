"use client";

import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Project } from "@/types";
import { healthMeta } from "@/lib/health";
import { formatDate, stageColor } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { initials } from "./project-card";

export type SortKey = "name" | "progress" | "targetDate";
export type Sort = { key: SortKey; dir: "asc" | "desc" };

export function ProjectsTable({
  projects,
  sort,
  onSort,
}: {
  projects: Project[];
  sort: Sort;
  onSort: (key: SortKey) => void;
}) {
  const router = useRouter();
  const sortProps = { sort, onSort };

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="border-b border-border bg-surface-muted text-left text-xs text-muted">
          <tr>
            <SortHeader label="Project" k="name" {...sortProps} />
            <th className="px-4 py-3 font-medium">Stage</th>
            <SortHeader label="Progress" k="progress" {...sortProps} />
            <th className="px-4 py-3 font-medium">Health</th>
            <th className="px-4 py-3 font-medium">Manager</th>
            <th className="px-4 py-3 text-right font-medium">Budget</th>
            <th className="px-4 py-3 text-right font-medium">Issues</th>
            <SortHeader label="Target" k="targetDate" {...sortProps} />
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => {
            const health = healthMeta[p.health];
            return (
              <tr
                key={p.id}
                onClick={() => router.push(`/projects/${p.id}`)}
                className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-surface-muted"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{ background: stageColor(p.stage) }}
                    >
                      {initials(p.name)}
                    </span>
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-muted">{p.area}, Pune</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="h-2 w-2 rounded-full" style={{ background: stageColor(p.stage) }} />
                    {p.stage}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted">
                      <div className="h-full rounded-full" style={{ width: `${p.progress}%`, background: health.color }} />
                    </div>
                    <span className="text-xs font-semibold">{p.progress}%</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", health.badge)}>{health.label}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">{p.manager}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">₹{p.budgetCr} Cr</td>
                <td className={cn("px-4 py-3 text-right font-medium", p.openIssues >= 8 && "text-danger")}>{p.openIssues}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDate(p.targetDate)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SortHeader({ label, k, sort, onSort }: { label: string; k: SortKey; sort: Sort; onSort: (key: SortKey) => void }) {
  const active = sort.key === k;
  const Icon = active && sort.dir === "asc" ? ChevronUp : ChevronDown;
  return (
    <th className="px-4 py-3 font-medium">
      <button onClick={() => onSort(k)} className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")}>
        {label}
        <Icon size={14} className={active ? "opacity-100" : "opacity-30"} />
      </button>
    </th>
  );
}