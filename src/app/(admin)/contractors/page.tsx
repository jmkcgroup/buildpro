import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Contracts & Contractors" };

export default function ContractorsPage() {
  return (
    <>
      <PageHeader title="Contracts & Contractors" description="Contractors, work orders and delays." />
      <ComingSoon step="Step 5" features={["Contractors list","Contractor detail","Work orders"]} />
    </>
  );
}
