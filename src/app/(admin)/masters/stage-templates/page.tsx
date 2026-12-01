import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Stage Templates" };

export default function StageTemplatesPage() {
  return (
    <>
      <PageHeader title="Stage Templates" description="Standard construction stages used in projects." />
      <ComingSoon step="Step 10" features={["Stage list","Stage order","Add / edit stage"]} />
    </>
  );
}
