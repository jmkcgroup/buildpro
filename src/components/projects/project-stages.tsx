import { Check, ChevronDown, CircleCheck, Clock, TriangleAlert } from "lucide-react";
import type { Project, ProjectStage } from "@/types";
import { getProjectStages } from "@/data/project-details";
import { formatDate } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { TodayMarker } from "./today-marker";

const statusBadge: Record<ProjectStage["status"], { label: string; className: string }> = {
  completed: { label: "Completed", className: "bg-success/10 text-success" },
  "in-progress": { label: "In progress", className: "bg-info/10 text-info" },
  pending: { label: "Pending", className: "bg-surface-muted text-muted" },
};

const scheduleTone: Record<ProjectStage["schedule"]["tone"], string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  muted: "text-muted",
};

export function ProjectStages({ project }: { project: Project }) {
  const stages = getProjectStages(project);

  return (
    <div className="space-y-5">
      <Gantt project={project} stages={stages} />

      <ol className="space-y-3">
        {stages.map((s, i) => (
          <StageCard key={s.name} stage={s} index={i} last={i === stages.length - 1} />
        ))}
      </ol>
    </div>
  );
}

function Gantt({ project, stages }: { project: Project; stages: ProjectStage[] }) {
  return (
    <Card>
      <CardTitle title="Stage Timeline" action={<span className="text-xs text-muted">Planned schedule vs progress</span>} />

      <div className="grid grid-cols-[7rem_1fr] gap-x-3 pt-5 sm:grid-cols-[10rem_1fr]">
        {/* Labels */}
        <div className="space-y-3">
          {stages.map((s) => (
            <div key={s.name} className="flex h-7 items-center gap-2 text-xs">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="truncate">{s.name}</span>
            </div>
          ))}
        </div>

        {/* Bars */}
        <div className="relative space-y-3">
          <TodayMarker start={project.startDate} end={project.targetDate} />
          {stages.map((s) => (
            <div key={s.name} className="relative h-7 rounded-md bg-surface-muted">
              <div
                className="absolute inset-y-0 overflow-hidden rounded-md"
                style={{
                  left: `${s.startFraction * 100}%`,
                  width: `${(s.endFraction - s.startFraction) * 100}%`,
                  background: `${s.color}33`,
                }}
                title={`${s.name}: ${formatDate(s.plannedStart)} – ${formatDate(s.plannedEnd)} · ${s.progress}%`}
              >
                <div className="h-full" style={{ width: `${s.progress}%`, background: s.color }} />
              </div>
            </div>
          ))}
        </div>

        {/* Axis */}
        <div />
        <div className="mt-2 flex justify-between text-[11px] text-muted">
          <span>{formatDate(project.startDate)}</span>
          <span>{formatDate(project.targetDate)}</span>
        </div>
      </div>
    </Card>
  );
}

function StageCard({ stage: s, index, last }: { stage: ProjectStage; index: number; last: boolean }) {
  const badge = statusBadge[s.status];
  const ScheduleIcon = s.schedule.tone === "success" ? CircleCheck : s.schedule.tone === "muted" ? Clock : TriangleAlert;
  const done = s.activities.filter((a) => a.done).length;

  return (
    <li className="relative flex gap-4">
      {/* Timeline rail */}
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            s.status === "pending" ? "border-2 border-dashed border-border bg-surface text-muted" : "text-white",
          )}
          style={s.status === "pending" ? undefined : { background: s.color }}
        >
          {s.status === "completed" ? <Check size={16} strokeWidth={3} /> : index + 1}
        </span>
        {!last && <span className="mt-1 w-0.5 flex-1 rounded-full bg-border" />}
      </div>

      <details
        open={s.status === "in-progress"}
        className={cn(
          "group mb-1 flex-1 rounded-2xl border bg-surface",
          s.status === "in-progress" ? "border-primary/40 shadow-sm" : "border-border",
        )}
      >
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 p-4 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{s.name}</h3>
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", badge.className)}>{badge.label}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {formatDate(s.plannedStart)} – {formatDate(s.plannedEnd)}
            </p>
          </div>
          <span className={cn("flex items-center gap-1 text-xs font-medium", scheduleTone[s.schedule.tone])}>
            <ScheduleIcon size={14} /> {s.schedule.text}
          </span>
          <div className="flex w-32 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full" style={{ width: `${s.progress}%`, background: s.color }} />
            </div>
            <span className="w-8 text-right text-xs font-semibold">{s.progress}%</span>
          </div>
          <ChevronDown size={16} className="text-muted transition-transform group-open:rotate-180" />
        </summary>

        <div className="border-t border-border px-4 py-3">
          <p className="mb-2 text-xs text-muted">
            Activities · {done} of {s.activities.length} done
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {s.activities.map((a) => (
              <li key={a.name} className="flex items-center gap-2 text-sm">
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                    a.done ? "border-transparent text-white" : "border-border",
                  )}
                  style={a.done ? { background: s.color } : undefined}
                >
                  {a.done && <Check size={12} strokeWidth={3} />}
                </span>
                <span className={a.done ? "" : "text-muted"}>{a.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </li>
  );
}
