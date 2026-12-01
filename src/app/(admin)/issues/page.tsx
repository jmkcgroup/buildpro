import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Issues & Resolution" };

export default function IssuesPage() {
  return (
    <>
      <PageHeader title="Issues & Resolution" description="Track issues from raised to closed." />
      <ComingSoon step="Step 6" features={["Issues table with filters","Issue detail + timeline","Raise new issue"]} />
    </>
  );
}
