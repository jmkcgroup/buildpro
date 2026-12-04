import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectForm } from "@/components/projects/project-form";

export const metadata: Metadata = { title: "New Site" };

export default function NewProjectPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="New Site" description="Create a new construction site." />
      <ProjectForm />
    </div>
  );
}
