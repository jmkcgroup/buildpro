import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { WorkforceOverview } from "@/components/workforce/workforce-overview";

export const metadata: Metadata = { title: "Workforce" };

export default function WorkforcePage() {
  return (
    <>
      <PageHeader title="Workforce" description="Labour attendance, wages and replacement requests across every site. Visitors and vehicles are in Gate Pass." />
      <WorkforceOverview />
    </>
  );
}
