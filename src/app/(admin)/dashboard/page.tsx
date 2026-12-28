import type { Metadata } from "next";
import { buildDashboard } from "@/data/dashboard";
import { getChecklists } from "@/lib/checklists";
import { getContractorData } from "@/lib/contractors";
import { getIssues, getProjects } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";
import { Greeting } from "@/components/dashboard/greeting";
import { DashboardActions } from "@/components/dashboard/dashboard-actions";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ProjectHealth } from "@/components/dashboard/project-health";
import { StagePipeline } from "@/components/dashboard/stage-pipeline";
import { IssuesSummary } from "@/components/dashboard/issues-summary";
import { KeyAlerts } from "@/components/dashboard/key-alerts";
import { SitesOverview } from "@/components/dashboard/sites-overview";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [projects, issues, { contractors }, checklists] = await Promise.all([getProjects(), getIssues(), getContractorData(), getChecklists()]);
  const { workers, replacements } = await getWorkforce();
  const labour = { present: workers.filter((w) => w.status !== "absent").length, gateEntries: workers.filter((w) => w.inTime).length, replacements: replacements.length };
  const data = buildDashboard(projects, issues, contractors.flatMap((c) => c.projects).filter((p) => p.behind).length, checklists.filter((c) => c.status === "pending").length, labour);
  return (
    <div className="space-y-6">
      {/* Greeting + actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Greeting />
        <DashboardActions />
      </div>

      {/* KPI cards */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {data.kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </section>

      {/* Project health + stage pipeline */}
      <section className="grid gap-6 lg:grid-cols-2">
        <ProjectHealth data={data} />
        <StagePipeline data={data} />
      </section>

      {/* Issues (2/3) + key alerts (1/3) */}
      <section className="grid gap-6 lg:grid-cols-3">
        <IssuesSummary data={data} />
        <KeyAlerts data={data} />
      </section>

      {/* Sites map + list */}
      <SitesOverview sites={projects} />
    </div>
  );
}
