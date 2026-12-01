import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Safety & Quality" };

export default function SafetyQualityPage() {
  return (
    <>
      <PageHeader title="Safety & Quality" description="Safety and quality checklists and observations." />
      <ComingSoon step="Step 7" features={["Safety checklists","Quality checklists","Checklist detail","Observations"]} />
    </>
  );
}
