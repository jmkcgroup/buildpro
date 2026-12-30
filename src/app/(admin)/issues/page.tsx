import type { Metadata } from "next";
import { AlertTriangle, CircleDot, Clock, Siren } from "lucide-react";
import { countByStatus } from "@/data/issues";
import type { Issue } from "@/types";
import { getIssues, getProjects } from "@/lib/strapi";
import { daysBetween } from "@/lib/stages";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { IssueList } from "@/components/issues/issue-list";
import { FlowPanel } from "@/components/flow-panel";

export const metadata: Metadata = { title: "Issues & Resolution" };

// Active = open + in-progress, those with the most first
function topBy(issues: Issue[], key: "projectName" | "assignedTo", n: number) {
  const counts = new Map<string, number>();
  for (const i of issues) if (i.status === "open" || i.status === "in-progress") counts.set(i[key], (counts.get(i[key]) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

function BarList({ rows, color }: { rows: [string, number][]; color: string }) {
  const max = rows[0]?.[1] ?? 1;
  return (
    <ul className="space-y-2.5">
      {rows.map(([label, value]) => (
        <li key={label} className="text-sm">
          <div className="mb-1 flex justify-between gap-2">
            <span className="truncate">{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function IssuesPage() {
  const [issues, projects] = await Promise.all([getIssues(), getProjects()]);
  const { open, resolved: awaiting } = countByStatus(issues);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const criticalOverdue = issues.filter((i) => i.status === "open" && i.priority === "critical" && daysBetween(i.raisedOn, today) > 3).length;
  const times = issues.flatMap((i) => (i.closedOn ? [daysBetween(i.raisedOn, i.closedOn)] : []));
  const average = times.length ? `${Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10} days` : "—";
  const criticalOpen = issues.filter((i) => i.status === "open" && i.priority === "critical").length;

  const stats = [
    { label: "Open issues", value: open, icon: CircleDot, tone: "text-warning bg-warning/10" },
    { label: "Critical open", value: criticalOpen, sub: `${criticalOverdue} overdue > 3 days`, icon: Siren, tone: "text-danger bg-danger/10" },
    { label: "Awaiting closure", value: awaiting, sub: "Resolved, pending approval", icon: AlertTriangle, tone: "text-violet-500 bg-violet-500/10" },
    { label: "Avg. resolution", value: average, sub: "Raised → closed", icon: Clock, tone: "text-success bg-success/10" },
  ];

  return (
    <>
      <PageHeader title="Issues & Resolution" description="Track every site issue across all sites, from raised to closed." />

      <FlowPanel roles={["Super Admin"]} inline />

      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${s.tone}`}>
              <s.icon size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted">{s.label}</p>
              <p className="text-xl font-semibold">{s.value}</p>
              {s.sub && <p className="truncate text-[11px] text-muted">{s.sub}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <IssueList issues={issues} showProject projectOptions={projects.map((p) => ({ id: p.id, name: p.name, area: p.area }))} />
        <div className="space-y-6">
          <Card>
            <CardTitle title="Active issues by site" />
            <BarList rows={topBy(issues, "projectName", 6)} color="var(--warning)" />
          </Card>
          <Card>
            <CardTitle title="Most issues by contractor" />
            <BarList rows={topBy(issues, "assignedTo", 5)} color="var(--primary)" />
          </Card>
        </div>
      </div>
    </>
  );
}
