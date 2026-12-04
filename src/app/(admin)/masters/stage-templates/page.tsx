import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { StageTemplateEditor } from "@/components/masters/stage-template-editor";

export const metadata: Metadata = { title: "Stage Templates" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Stage Templates"
        description="Stages for each Block / Work Type. A new block gets its type's stages automatically."
      />
      <StageTemplateEditor />
    </>
  );
}
