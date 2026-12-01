import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Checklist Templates" };

export default function ChecklistTemplatesPage() {
  return (
    <>
      <PageHeader title="Checklist Templates" description="Reusable safety and quality checklists." />
      <ComingSoon step="Step 10" features={["Template list","Checklist items","Add / edit template"]} />
    </>
  );
}
