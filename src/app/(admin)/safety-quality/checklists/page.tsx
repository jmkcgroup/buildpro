import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { TemplateBuilder } from "@/components/checklists/template-builder";

export const metadata: Metadata = { title: "Checklists" };

// Role-wise custom checklists: title (e.g. Parking) + points, har point ek role ko.
export default function Page() {
  return (
    <>
      <PageHeader title="Checklists" description="Build checklists for any work, mark them mandatory and assign every point to the role that does it." />
      <TemplateBuilder />
    </>
  );
}
