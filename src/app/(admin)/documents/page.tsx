import type { Metadata } from "next";
import { ManageDocs } from "@/components/manage-docs";
import { ManageSiteDocs } from "@/components/manage-site-docs";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Documents" };

export default function Page() {
  return (
    <>
      <PageHeader title="Documents" description="Allot documents and drawings to each role. An update notifies that role." />
      <ManageDocs />
      <PageHeader title="Site Documents" description="Site graphics, measurements, maps, fire exit layouts. Shown to every role in every dashboard." />
      <ManageSiteDocs />
    </>
  );
}
