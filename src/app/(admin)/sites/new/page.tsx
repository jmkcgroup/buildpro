import type { Metadata } from "next";
import { projects } from "@/data/projects";
import { contractors } from "@/data/contractors";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectForm } from "@/components/projects/project-form";

export const metadata: Metadata = { title: "New Site" };

export default function NewProjectPage() {
  const managers = [...new Set(projects.map((p) => p.manager))].sort();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="New Site" description="Create a new construction site." />
      <ProjectForm managers={managers} contractors={contractors} />
    </div>
  );
}
