import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { WorkforceOverview } from "@/components/workforce/workforce-overview";
import { getContractorData } from "@/lib/contractors";
import { getProjects } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";

export const metadata: Metadata = { title: "Workforce" };

export default async function WorkforcePage() {
  const [{ workers, replacements }, projects, { contractors }] = await Promise.all([getWorkforce(), getProjects(), getContractorData()]);
  return (
    <>
      <PageHeader title="Workforce" description="Labour attendance, wages and replacement requests across every site. Visitors and vehicles are in Gate Pass." />
      <WorkforceOverview workers={workers} replacements={replacements} projects={projects.map((p) => ({ id: p.id, name: p.name }))} contractorNames={Object.fromEntries(contractors.map((c) => [c.id, c.name]))} />
    </>
  );
}
