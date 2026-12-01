import Link from "next/link";
import { CalendarDays, CircleAlert, MapPin, UserRound } from "lucide-react";
import type { Project } from "@/types";
import { healthMeta } from "@/lib/health";
import { formatDate, stageColor } from "@/lib/stages";
import { cn } from "@/lib/utils";

export function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2);
}

export function ProjectCard({ project: p }: { project: Project }) {
  const health = healthMeta[p.health];
  const color = stageColor(p.stage);

  return (
    <Link
      href={`/projects/${p.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-all hover:-translate-y-0.5 hover:shadow-lg"
    >
      {/* Cover: stage color gradient + initials */}
      <div
        className="relative flex h-20 items-end px-4 pb-0"
        style={{ background: `linear-gradient(135deg, ${color}40, ${color}10)` }}
      >
        <span
          className="flex h-12 w-12 translate-y-1/2 items-center justify-center rounded-xl border-4 border-surface text-sm font-bold text-white"
          style={{ background: color }}
        >
          {initials(p.name)}
        </span>
        <span className={cn("absolute right-3 top-3 rounded-full px-2 py-0.5 text-[11px] font-medium", health.badge)}>
          {health.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-8">
        <h3 className="font-semibold group-hover:text-primary">{p.name}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
          <MapPin size={12} /> {p.area}, Pune
        </p>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: color }} />
              {p.stage}
            </span>
            <span className="font-semibold">{p.progress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full" style={{ width: `${p.progress}%`, background: health.color }} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs text-muted">
          <span className="flex items-center gap-1" title="Target date">
            <CalendarDays size={13} className="shrink-0" /> <span className="truncate">{formatDate(p.targetDate)}</span>
          </span>
          <span className={cn("flex items-center gap-1", p.openIssues >= 8 && "text-danger")} title="Open issues">
            <CircleAlert size={13} className="shrink-0" /> {p.openIssues} issues
          </span>
          <span className="flex items-center gap-1" title="Project manager">
            <UserRound size={13} className="shrink-0" /> <span className="truncate">{p.manager.split(" ")[0]}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
