import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Sites & Stages" };

export default function SitesPage() {
  return (
    <>
      <PageHeader title="Sites & Stages" description="Every site and the construction stage it is in." />
      <ComingSoon step="Step 4" features={["Sites list","Stage timeline","Stage-wise board"]} />
    </>
  );
}
