import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Gauge, IndianRupee, ShieldCheck } from "lucide-react";
import { getProjectReport } from "@/data/project-report";
import { getContractorRanking } from "@/data/contractor-performance";
import { healthMeta } from "@/lib/health";
import { getChecklists } from "@/lib/checklists";
import { getContractorData } from "@/lib/contractors";
import { getIssues, getProjects } from "@/lib/strapi";
import { formatDate } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { CostByProjectChart, IssueTrendChart } from "@/components/projects/report/charts";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default async function ReportsPage() {
  const [projects, issues, checklists, { contractors }] = await Promise.all([getProjects(), getIssues(), getChecklists(), getContractorData()]);
  if (!projects.length) return <PageHeader title="Reports & Analytics" description="No sites yet. Add a site to see reports." />;
  // Compute each project's report once; the portfolio numbers are summed from these.
  const rows = projects.map((p) => ({ p, r: getProjectReport(p, issues, checklists) }));
  const sum = (f: (x: (typeof rows)[number]) => number) => rows.reduce((s, x) => s + f(x), 0);

  const budget = sum((x) => x.r.cost.budget);
  const spent = sum((x) => x.r.cost.spent);
  const closed = sum((x) => x.r.issuesClosed);
  const raised = sum((x) => x.r.issuesTotal);
  const avgProgress = Math.round(sum((x) => x.p.progress) / rows.length);
  const avgPass = Math.round(sum((x) => x.r.safety.passRate) / rows.length);

  // 9B: sum the issue trend of all sites (month-wise), plus each site's cost snapshot
  const issueTrend = rows[0].r.issueTrend.map((m, i) => ({
    label: m.label,
    raised: sum((x) => x.r.issueTrend[i].raised),
    closed: sum((x) => x.r.issueTrend[i].closed),
  }));
  const costByProject = rows.map(({ p, r }) => ({
    label: p.name.split(" ")[0],
    budget: r.cost.budget,
    planned: r.cost.plannedToDate,
    spent: r.cost.spent,
  }));

  const ranking = getContractorRanking(contractors, issues);

  const kpis = [
    { label: "Portfolio progress", value: `${avgProgress}%`, sub: `${projects.length} sites`, icon: Gauge, tone: "bg-primary-soft text-primary" },
    { label: "Budget spent", value: `₹${spent.toFixed(1)} Cr`, sub: `${budget ? Math.round((spent / budget) * 100) : 0}% of ₹${budget} Cr`, icon: IndianRupee, tone: "bg-warning/10 text-warning" },
    { label: "Issues closed", value: closed, sub: `of ${raised} raised`, icon: CircleCheck, tone: "bg-success/10 text-success" },
    { label: "Checklist pass rate", value: `${avgPass}%`, sub: "avg. across sites", icon: ShieldCheck, tone: "bg-info/10 text-info" },
  ];

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description={`Portfolio-wide performance · Data as of ${formatDate(new Date().toLocaleDateString("en-CA"))}`}
        actions={<PrintButton />}
      />

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-2xl border border-border bg-surface p-4 break-inside-avoid">
              <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", k.tone)}>
                <k.icon size={16} />
              </span>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{k.value}</p>
              <p className="text-xs text-muted">{k.label}</p>
              <p className="mt-0.5 text-[11px] text-muted">{k.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="break-inside-avoid lg:col-span-2">
            <CardTitle title="Issue Trend" action={<span className="text-[11px] text-muted">Raised vs closed · 6 months</span>} />
            <IssueTrendChart data={issueTrend} />
          </Card>
          <Card className="break-inside-avoid lg:col-span-3">
            <CardTitle title="Cost by Site" action={<span className="text-[11px] text-muted">Budget · Planned to date · Spent (₹ Cr)</span>} />
            <CostByProjectChart data={costByProject} />
          </Card>
        </div>

        {/* Project scorecard: one row per project, click for its detailed report */}
        <Card className="break-inside-avoid">
          <CardTitle title="Site Scorecard" />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="py-2 pr-3 font-medium">Site</th>
                  <th className="px-3 font-medium">Health</th>
                  <th className="px-3 font-medium">Progress</th>
                  <th className="px-3 font-medium">Budget used</th>
                  <th className="px-3 font-medium">Cost vs plan</th>
                  <th className="px-3 font-medium">Issues closed</th>
                  <th className="px-3 font-medium">Avg. resolution</th>
                  <th className="pl-3 font-medium">Pass rate</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, r }) => {
                  const over = r.cost.variancePct > 0;
                  return (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface-muted/50">
                      <td className="py-3 pr-3">
                        <Link href={`/sites/${p.id}/report`} className="font-medium hover:text-primary">
                          {p.name}
                        </Link>
                        <p className="text-[11px] text-muted">{p.stage}</p>
                      </td>
                      <td className="px-3">
                        <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", healthMeta[p.health].badge)}>
                          {healthMeta[p.health].label}
                        </span>
                      </td>
                      <td className="px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted">
                            <div className="h-full rounded-full" style={{ width: `${p.progress}%`, background: healthMeta[p.health].color }} />
                          </div>
                          <span className="text-xs tabular-nums">{p.progress}%</span>
                        </div>
                      </td>
                      <td className="px-3 tabular-nums">
                        {r.cost.usedPct}% <span className="text-[11px] text-muted">of ₹{r.cost.budget} Cr</span>
                      </td>
                      <td className={cn("px-3 tabular-nums font-medium", over ? "text-danger" : "text-success")}>
                        {over ? "+" : ""}{r.cost.variancePct}%
                      </td>
                      <td className="px-3 tabular-nums">{r.issuesClosed}/{r.issuesTotal}</td>
                      <td className="px-3 tabular-nums">{r.avgResolution} days</td>
                      <td className={cn("pl-3 tabular-nums", r.safety.passRate < 80 && "text-danger")}>{r.safety.passRate}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* 9C: contractor ranking, by score */}
        <Card className="break-inside-avoid">
          <CardTitle
            title="Contractor Performance"
            action={<span className="text-[11px] text-muted">Score = closure 35 · speed 25 · on-schedule 25 · rating 15</span>}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="px-3 font-medium">Contractor</th>
                  <th className="px-3 font-medium">Score</th>
                  <th className="px-3 font-medium">Issues closed</th>
                  <th className="px-3 font-medium">Avg. resolution</th>
                  <th className="px-3 font-medium">On schedule</th>
                  <th className="pl-3 font-medium">Rating</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((c, i) => {
                  const tone = c.score >= 75 ? "var(--success)" : c.score >= 60 ? "var(--warning)" : "var(--danger)";
                  return (
                    <tr key={c.id} className="border-b border-border last:border-0 hover:bg-surface-muted/50">
                      <td className="py-3 pr-3">
                        <span
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                            i < 3 ? "bg-primary-soft text-primary" : "text-muted",
                          )}
                        >
                          {i + 1}
                        </span>
                      </td>
                      <td className="px-3">
                        <p className="font-medium">{c.name}</p>
                        <p className="text-[11px] text-muted">{c.trade}</p>
                      </td>
                      <td className="px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted">
                            <div className="h-full rounded-full" style={{ width: `${c.score}%`, background: tone }} />
                          </div>
                          <span className="text-xs font-semibold tabular-nums">{c.score}</span>
                        </div>
                      </td>
                      <td className="px-3 tabular-nums">{c.closed}/{c.total}</td>
                      <td className="px-3 tabular-nums">{c.total ? `${c.avgDays} days` : "–"}</td>
                      <td className={cn("px-3 tabular-nums", c.onTime < c.sites && "text-danger")}>
                        {c.onTime}/{c.sites} sites
                      </td>
                      <td className="pl-3 tabular-nums">★ {c.rating.toFixed(1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
