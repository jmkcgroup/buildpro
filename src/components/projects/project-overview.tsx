import Link from "next/link";
import { ArrowRight, Check, ChevronRight, CircleAlert, ClipboardList, Flag, Handshake, HardHat } from "lucide-react";
import type { Issue, Project } from "@/types";
import { getProjectStages, getProjectTeam } from "@/data/project-details";
import { priorityMeta } from "@/lib/health";
import { send } from "@/lib/strapi";
import { daysAgoText, formatDate, stageTint } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { initials } from "./project-card";

type Stats = { checklistPending: number; workersToday: number };

export function ProjectOverview({ project, recent, stats }: { project: Project; recent: Issue[]; stats: Stats }) {
  const base = `/sites/${project.id}`;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <StageProgress project={project} base={base} />
        <RecentIssues issues={recent} base={base} />
      </div>
      <div className="space-y-5">
        <QuickStats project={project} base={base} stats={stats} />
        <NextMilestone project={project} />
        <ProjectTeam project={project} />
      </div>
    </div>
  );
}

function viewLink(href: string, label = "View all") {
  return (
    <Link href={href} className="text-xs font-medium text-primary hover:underline">
      {label}
    </Link>
  );
}

// Horizontal stage timeline
function StageProgress({ project, base }: { project: Project; base: string }) {
  const stages = getProjectStages(project);

  return (
    <Card>
      <CardTitle title="Stage Progress" action={viewLink(`${base}/stages`, "Stage details")} />
      <ol className="grid grid-cols-5">
        {stages.map((s, i) => (
          <li
            key={s.name}
            className="relative rounded-xl"
            style={{ background: `${s.color}${s.status === "pending" ? "0d" : "1a"}` }}
          >
            {/* Connector line */}
            {i > 0 && (
              <span
                className="absolute right-1/2 top-7 h-0.5 w-full -translate-y-1/2"
                style={{ background: s.status === "pending" ? "var(--border)" : stages[i - 1].color }}
              />
            )}
            <Link
              href={`${base}/stages#stage-${i}`}
              title={`View steps, dates and approvals for ${s.name}`}
              className="relative z-10 flex flex-col items-center p-2 text-center"
            >
            <span className="relative z-10">
              {s.status === "completed" ? (
                <span className="flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ background: s.color }}>
                  <Check size={18} strokeWidth={3} />
                </span>
              ) : s.status === "in-progress" ? (
                <span className="block rounded-full bg-surface" style={{ color: s.color }}>
                  <ProgressRing value={s.progress} size={40} stroke={4} />
                </span>
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-border bg-surface text-xs text-muted">
                  {i + 1}
                </span>
              )}
            </span>
            <span className={cn("mt-2 text-xs font-medium", s.status === "pending" && "text-muted")}>{s.name}</span>
            <span className="hidden text-[11px] text-muted sm:block">
              {s.status === "completed" ? "Completed" : s.status === "in-progress" ? "In progress" : "Pending"}
            </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function RecentIssues({ issues, base }: { issues: Issue[]; base: string }) {
  return (
    <Card>
      <CardTitle title="Recent Issues" action={viewLink(`${base}/issues`)} />
      {!issues.length && <p className="text-sm text-muted">No open issues.</p>}
      <ul className="divide-y divide-border">
        {issues.map((issue) => {
          const pr = priorityMeta[issue.priority];
          return (
            <li key={issue.id} style={stageTint(issue.stage)}>
              <Link href={`${base}/issues`} className="group flex items-center gap-3 px-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-muted">
                  <CircleAlert size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium group-hover:text-primary">{issue.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {issue.location} · {issue.stage} · Raised by {issue.raisedBy}
                  </span>
                </span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", pr.badge)}>{pr.label}</span>
                <span className="hidden w-20 shrink-0 text-right text-xs text-muted sm:block">{daysAgoText(issue.raisedOn)}</span>
                <ChevronRight size={16} className="shrink-0 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function QuickStats({ project, base, stats }: { project: Project; base: string; stats: Stats }) {
  const s = { ...stats, openIssues: project.openIssues, contractors: project.contractors };
  const tiles = [
    { label: "Open issues", value: s.openIssues, icon: CircleAlert, href: `${base}/issues`, tone: "bg-danger/10 text-danger" },
    { label: "Checklists pending", value: s.checklistPending, icon: ClipboardList, href: `${base}/checklist`, tone: "bg-warning/10 text-warning" },
    { label: "Workers today", value: s.workersToday, icon: HardHat, href: `${base}/workforce`, tone: "bg-info/10 text-info" },
    { label: "Contractors", value: s.contractors, icon: Handshake, href: `${base}/workforce`, tone: "bg-primary-soft text-primary" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {tiles.map((t) => (
        <Link
          key={t.label}
          href={t.href}
          className="rounded-2xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}>
            <t.icon size={16} />
          </span>
          <p className="mt-3 text-2xl font-semibold">{t.value}</p>
          <p className="text-xs text-muted">{t.label}</p>
        </Link>
      ))}
    </div>
  );
}

function NextMilestone({ project }: { project: Project }) {
  const stages = getProjectStages(project);
  // a new site may have no stage in progress: take the first unfinished one
  let idx = stages.findIndex((s) => s.status === "in-progress");
  if (idx < 0) idx = stages.findIndex((s) => s.status !== "completed");
  const current = stages[idx];
  const next = stages[idx + 1];

  if (!project.stageList?.length || !current) {
    return (
      <Card>
        <CardTitle title="Next Milestone" />
        <p className="text-sm text-muted">{current ? "No stage plan added yet." : "All stages completed."}</p>
      </Card>
    );
  }

  return (
    <Card>
      <CardTitle title="Next Milestone" />
      <div className="flex gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: `${current.color}20`, color: current.color }}>
          <Flag size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{current.name} completion</p>
          <p className="text-xs text-muted">Planned by {formatDate(current.plannedEnd)}</p>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full" style={{ width: `${current.progress}%`, background: current.color }} />
            </div>
            <span className="text-xs font-semibold">{current.progress}%</span>
          </div>
        </div>
      </div>
      <p className="mt-4 flex items-center gap-1.5 border-t border-border pt-3 text-xs text-muted">
        {next ? (
          <>
            Up next <ArrowRight size={12} />
            <span className="font-medium text-foreground">{next.name}</span>
          </>
        ) : (
          "Final stage: site handover"
        )}
      </p>
    </Card>
  );
}

// The site record's manager, then everyone saved on the site (New Site form and Team tab)
async function ProjectTeam({ project }: { project: Project }) {
  const saved = await send("GET", `/site-team-members?filters[project][slug][$eq]=${encodeURIComponent(project.id)}&populate[member]=true&pagination[pageSize]=100`)
    .then((r) => r.data as { role: string | null; member: { name: string | null } | null }[])
    .catch(() => []);
  const team = [...getProjectTeam(project), ...saved.map((t) => ({ name: t.member?.name ?? "", role: t.role ?? "" }))]
    .filter((m, i, all) => m.name && all.findIndex((x) => x.name === m.name && x.role === m.role) === i);

  return (
    <Card>
      <CardTitle title="Project Team" />
      {!team.length && <p className="text-sm text-muted">No team added yet.</p>}
      <ul className="space-y-3">
        {team.map((m) => (
          <li key={`${m.name}-${m.role}`}className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
              {initials(m.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{m.name}</p>
              <p className="text-xs text-muted">{m.role}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
