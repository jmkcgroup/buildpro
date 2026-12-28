import { CircleCheck, Clock, Gauge, IndianRupee, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import type { Checklist, Issue, Project } from "@/types";
import { getProjectReport } from "@/data/project-report";
import { formatDate } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { PrintButton } from "@/components/ui/print-button";
import { CostChart, IssueTrendChart } from "./charts";

export function ProjectReport({ project, issues, checklists }: { project: Project; issues: Issue[]; checklists: Checklist[] }) {
  const r = getProjectReport(project, issues, checklists);
  const over = r.cost.variancePct > 0;
  const VarIcon = over ? TrendingUp : TrendingDown;

  const kpis = [
    { label: "Overall progress", value: `${r.progress}%`, sub: `Stage: ${project.stage}`, icon: Gauge, tone: "bg-primary-soft text-primary" },
    { label: "Issues closed", value: r.issuesClosed, sub: `of ${r.issuesTotal} raised`, icon: CircleCheck, tone: "bg-success/10 text-success" },
    { label: "Avg. resolution", value: `${r.avgResolution} days`, sub: "raised → closed", icon: Clock, tone: "bg-info/10 text-info" },
    { label: "Budget used", value: `₹${r.cost.spent.toFixed(1)} Cr`, sub: `${r.cost.usedPct}% of ₹${r.cost.budget} Cr`, icon: IndianRupee, tone: "bg-warning/10 text-warning" },
  ];

  return (
    <div className="space-y-5">
      {/* Report header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Site Report</h2>
          <p className="text-sm text-muted">
            {project.name} · Data as of {formatDate(new Date().toLocaleDateString("en-CA"))}
          </p>
        </div>
        <PrintButton />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-surface p-4 break-inside-avoid">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", k.tone)}>
              <k.icon size={16} />
            </span>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{k.value}</p>
            <p className="text-xs text-muted">{k.label}</p>
            <p className="mt-0.5 text-[11px] text-muted">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Progress by stage: CSS bars */}
        <Card className="break-inside-avoid">
          <CardTitle title="Progress by Stage" />
          <div className="flex h-[200px] items-end gap-3 border-b border-border px-1">
            {r.stages.map((s) => (
              <div key={s.name} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-xs font-semibold">{s.progress}%</span>
                <div className="relative w-full max-w-12 flex-1 overflow-hidden rounded-t-lg bg-surface-muted">
                  <div className="absolute inset-x-0 bottom-0 rounded-t-lg" style={{ height: `${s.progress}%`, background: s.color }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-3 px-1">
            {r.stages.map((s) => (
              <span key={s.name} className="flex-1 text-center text-[11px] leading-tight text-muted">{s.name}</span>
            ))}
          </div>
        </Card>

        {/* Issue trend */}
        <Card className="break-inside-avoid">
          <CardTitle
            title="Issue Trend · last 6 months"
            action={
              <div className="flex gap-3 text-[11px] text-muted">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" />Raised</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-success" />Closed</span>
              </div>
            }
          />
          <IssueTrendChart data={r.issueTrend} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Cost vs budget */}
        <Card className="break-inside-avoid lg:col-span-2">
          <CardTitle
            title="Cost vs Budget (cumulative)"
            action={
              <span
                className={cn(
                  "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                  over ? "bg-danger/10 text-danger" : "bg-success/10 text-success",
                )}
              >
                <VarIcon size={13} />
                {Math.abs(r.cost.variancePct)}% {over ? "over" : "under"} plan
              </span>
            }
          />
          <CostChart data={r.cost.points} over={over} />
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 border-t-2 border-dashed border-muted" />Planned</span>
            <span className="flex items-center gap-1.5">
              <span className={cn("h-0.5 w-4", over ? "bg-danger" : "bg-success")} />Actual
            </span>
            <span>
              Spent <span className="font-semibold text-foreground">₹{r.cost.spent.toFixed(1)} Cr</span> vs planned{" "}
              <span className="font-semibold text-foreground">₹{r.cost.plannedToDate.toFixed(1)} Cr</span> to date
            </span>
          </div>
        </Card>

        {/* Safety & quality */}
        <Card className="break-inside-avoid">
          <CardTitle title="Safety & Quality" />
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success">
              <ShieldCheck size={20} />
            </span>
            <div>
              <p className="text-2xl font-semibold">{r.safety.passRate}%</p>
              <p className="text-xs text-muted">Checklist pass rate</p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-success" style={{ width: `${r.safety.passRate}%` }} />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {[
              ["Checklists", r.safety.total],
              ["Pending approval", r.safety.pending],
              ["Safety / Quality", `${r.safety.safety} / ${r.safety.quality}`],
              ["Failed items", r.safety.failedItems],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface-muted p-3">
                <dt className="text-[11px] text-muted">{label}</dt>
                <dd className={cn("text-lg font-semibold", label === "Failed items" && Number(value) > 0 && "text-danger")}>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}
