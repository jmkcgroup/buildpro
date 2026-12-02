import { notFound } from "next/navigation";
import { getProject, projects } from "@/data/projects";
import { contractors, getAssignmentsByProject } from "@/data/contractors";
import { ProjectForm } from "@/components/projects/project-form";

export default async function EditProjectPage({ params }: PageProps<"/projects/[id]/edit">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const managers = [...new Set(projects.map((p) => p.manager))].sort();

  return (
    <div className="max-w-4xl">
      <h2 className="mb-4 text-lg font-semibold">Edit project</h2>
      <ProjectForm
        project={project}
        managers={managers}
        contractors={contractors}
        assignedContractorIds={getAssignmentsByProject(project.id).map((a) => a.contractorId)}
      />
    </div>
  );
}
