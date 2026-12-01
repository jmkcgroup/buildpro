import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "New Project" };

export default function NewProjectPage() {
  return (
    <>
      <PageHeader title="New Project" description="Create a new construction project." />
      <ComingSoon step="Step 3I" features={["Project details", "Location", "Dates & budget", "Assign manager", "Stages"]} />
    </>
  );
}
