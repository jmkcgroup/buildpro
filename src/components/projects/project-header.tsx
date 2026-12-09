"use client";

import Link from "next/link";
import { ArrowLeft, CalendarDays, Check, Handshake, Hourglass, IndianRupee, Layers, MapPin, Pencil, UserRound } from "lucide-react";
import { setEditMode, useEditMode, useSiteItems } from "@/lib/site-store";
import type { Project } from "@/types";
import { healthMeta } from "@/lib/health";
import { formatDate, stageColor } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";
import { initials } from "./project-card";
import { DaysLeft } from "./days-left";
import { AddMenu } from "./add-menu";

export function ProjectHeader({ project }: { project: Project }) {
  // Values saved from the Edit details form are applied on top of the dummy project
  const p = useSiteItems("details", project.id, [project])[0] ?? project;
  const editMode = useEditMode();
  const health = healthMeta[p.health];
  const color = stageColor(p.stage);

  const facts = [
    { icon: UserRound, label: "Project Manager", value: p.manager },
    { icon: CalendarDays, label: "Timeline", value: `${formatDate(p.startDate)} → ${formatDate(p.targetDate)}` },
    { icon: Hourglass, label: "Remaining", value: <DaysLeft targetDate={p.targetDate} /> },
    { icon: IndianRupee, label: "Budget", value: `₹${p.budgetCr} Cr` },
    { icon: Layers, label: "Sites", value: p.sites },
    { icon: Handshake, label: "Contractors", value: p.contractors },
  ];

  return (
    <div className={cn("relative z-10 rounded-2xl border bg-surface", editMode ? "border-primary" : "border-border")}>
      {editMode && (
        <p className="rounded-t-2xl bg-primary px-5 py-1.5 text-xs font-medium text-white print:hidden">
          Edit mode on: use ✏️ / 🗑 in each tab. Use &quot;Edit details&quot; for site info.
        </p>
      )}
      {/* Cover band */}
      <div className={cn("flex h-20 items-start justify-between px-5 pt-4", !editMode && "rounded-t-2xl")} style={{ background: `linear-gradient(135deg, ${color}45, ${color}10)` }}>
        <Link href="/sites" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground print:invisible">
          <ArrowLeft size={14} /> All sites
        </Link>
        <div className="flex gap-2 print:hidden">
          {editMode ? (
            <>
              <Link href={`/sites/${p.id}/edit`} className={cn(buttonStyles("outline"), "h-8 text-xs")}>
                <Pencil size={14} /> Edit details
              </Link>
              <button onClick={() => setEditMode(false)} className={cn(buttonStyles("primary"), "h-8 text-xs")}>
                <Check size={14} /> Done
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setEditMode(true)} className={cn(buttonStyles("outline"), "h-8 text-xs")}>
                <Pencil size={14} /> Edit
              </button>
              <AddMenu project={p} />
            </>
          )}
        </div>
      </div>

      <div className="px-5 pb-5">
        <div className="flex flex-wrap items-end gap-4">
          <span
            className="-mt-8 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-4 border-surface text-lg font-bold text-white"
            style={{ background: color }}
          >
            {initials(p.name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{p.name}</h1>
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", health.badge)}>{health.label}</span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="flex items-center gap-1"><MapPin size={14} /> {p.area}, Pune</span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} /> Stage: {p.stage}
              </span>
            </p>
          </div>
          <div style={{ color: health.color }}>
            <ProgressRing value={p.progress} />
          </div>
        </div>

        {/* Facts strip */}
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-3 xl:grid-cols-6">
          {facts.map((f) => (
            <div key={f.label} className="flex gap-2.5">
              <f.icon size={16} className="mt-0.5 shrink-0 text-muted" />
              <div className="min-w-0">
                <dt className="text-[11px] uppercase tracking-wide text-muted">{f.label}</dt>
                <dd className="text-sm font-medium">{f.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
