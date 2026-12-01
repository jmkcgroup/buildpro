import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Issue Categories" };

export default function IssueCategoriesPage() {
  return (
    <>
      <PageHeader title="Issue Categories" description="Issue types and priority levels." />
      <ComingSoon step="Step 10" features={["Categories","Priority levels","Add / edit category"]} />
    </>
  );
}
