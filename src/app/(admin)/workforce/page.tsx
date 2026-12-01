import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Workforce & Gate Pass" };

export default function WorkforcePage() {
  return (
    <>
      <PageHeader title="Workforce & Gate Pass" description="Workers, attendance, gate entries and wages." />
      <ComingSoon step="Step 8" features={["Workers (KYC)","Daily attendance + wages","Gate in/out log","Replacement requests"]} />
    </>
  );
}
