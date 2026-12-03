import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Gauge, IndianRupee, ShieldCheck } from "lucide-react";
import { projects } from "@/data/projects";
import { getProjectReport } from "@/data/project-report";
import { healthMeta } from "@/lib/health";
import { DATA_AS_OF, formatDate } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default function ReportsPage() {
  // Har project ki report ek baar nikaalo; portfolio numbers inhi se jodte hain.
  const rows = projects.map((p) => ({ p, r: getProjectReport(p) }));
  const sum = (f: (x: (typeof rows)[number]) => number) => rows.reduce((s, x) => s + f(x), 0);

  const budget = sum((x) => x.r.cost.budget);
  const spent = sum((x) => x.r.cost.spent);
  const closed = sum((x) => x.r.issuesClosed);
  const raised = sum((x) => x.r.issuesTotal);
  const avgProgress = Math.round(sum((x) => x.p.progress) / rows.length);
  const avgPass = Math.round(sum((x) => x.r.safety.passRate) / rows.length);

  const kpis = [
    { label: "Portfolio progress", value: `${avgProgress}%`, sub: `${projects.length} sites`, icon: Gauge, tone: "bg-primary-soft text-primary" },
    { label: "Budget spent", value: `₹${spent.toFixed(1)} Cr`, sub: `${Math.round((spent / budget) * 100)}% of ₹${budget} Cr`, icon: IndianRupee, tone: "bg-warning/10 text-warning" },
    { label: "Issues closed", value: closed, sub: `of ${raised} raised`, icon: CircleCheck, tone: "bg-success/10 text-success" },
    { label: "Checklist pass rate", value: `${avgPass}%`, sub: "avg. across sites", icon: ShieldCheck, tone: "bg-info/10 text-info" },
  ];

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description={`Portfolio-wide performance · Data as of ${formatDate(DATA_AS_OF)}`}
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

        {/* Project scorecard: har project ek row, click par uski detailed report */}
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
      </div>
    </>
  );
}
