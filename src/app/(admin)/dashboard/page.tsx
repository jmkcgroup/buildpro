import type { Metadata } from "next";
import { kpis } from "@/data/dashboard";
import { Greeting } from "@/components/dashboard/greeting";
import { DashboardActions } from "@/components/dashboard/dashboard-actions";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ProjectHealth } from "@/components/dashboard/project-health";
import { StagePipeline } from "@/components/dashboard/stage-pipeline";
import { IssuesSummary } from "@/components/dashboard/issues-summary";
import { KeyAlerts } from "@/components/dashboard/key-alerts";
import { SitesOverview } from "@/components/dashboard/sites-overview";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Greeting + actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Greeting />
        <DashboardActions />
      </div>

      {/* KPI cards */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </section>

      {/* Project health + stage pipeline */}
      <section className="grid gap-6 lg:grid-cols-2">
        <ProjectHealth />
        <StagePipeline />
      </section>

      {/* Issues (2/3) + key alerts (1/3) */}
      <section className="grid gap-6 lg:grid-cols-3">
        <IssuesSummary />
        <KeyAlerts />
      </section>

      {/* Sites map + list */}
      <SitesOverview />
    </div>
  );
}
