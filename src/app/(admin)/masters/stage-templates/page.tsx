import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { StageTemplateEditor } from "@/components/masters/stage-template-editor";

export const metadata: Metadata = { title: "Stage Templates" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Stage Templates"
        description="Har Block / Work Type ki apni stages. Naya block add karne par uske type ki stages apne aap lagti hain."
      />
      <StageTemplateEditor />
    </>
  );
}
