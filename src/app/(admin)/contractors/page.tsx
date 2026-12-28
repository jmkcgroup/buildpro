import type { Metadata } from "next";
import { getContractorData } from "@/lib/contractors";
import { PageHeader } from "@/components/ui/page-header";
import { ContractorsBrowser } from "@/components/contractors/contractors-browser";

export const metadata: Metadata = { title: "Contracts & Contractors" };

export default async function ContractorsPage() {
  const { contractors, contracts, projectNames } = await getContractorData();

  return (
    <>
      <PageHeader title="Contracts & Contractors" description="Contractor performance, site assignments and contracts." />
      <ContractorsBrowser contractors={contractors} contracts={contracts} projectNames={projectNames} />
    </>
  );
}
