import type { Metadata } from "next";
import { contracts, getContractorSummaries } from "@/data/contracts";
import { projects } from "@/data/projects";
import { PageHeader } from "@/components/ui/page-header";
import { ContractorsBrowser } from "@/components/contractors/contractors-browser";

export const metadata: Metadata = { title: "Contracts & Contractors" };

export default function ContractorsPage() {
  const projectNames = Object.fromEntries(projects.map((p) => [p.id, p.name]));

  return (
    <>
      <PageHeader title="Contracts & Contractors" description="Contractor performance, project assignments and contracts." />
      <ContractorsBrowser contractors={getContractorSummaries()} contracts={contracts} projectNames={projectNames} />
    </>
  );
}
