import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default function ReportsPage() {
  return (
    <>
      <PageHeader title="Reports & Analytics" description="Progress, issue and cost reports across projects." />
      <ComingSoon step="Step 9" features={["Company report","Project report","Progress by stage chart","Issue trend","Project cost","Export"]} />
    </>
  );
}
