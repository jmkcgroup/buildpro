import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { TemplateBuilder } from "@/components/checklists/template-builder";

export const metadata: Metadata = { title: "Checklists" };

// Process-wise checklists: title (e.g. Parking) + type + points.
export default function Page() {
  return (
    <>
      <PageHeader title="Checklists" description="One checklist per process — pick its type, add the points and mark it mandatory if needed." />
      <TemplateBuilder />
    </>
  );
}
