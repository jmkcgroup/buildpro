import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { ProjectForm } from "@/components/projects/project-form";

export default async function EditProjectPage({ params }: PageProps<"/sites/[id]/edit">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return (
    <div className="max-w-4xl">
      <h2 className="mb-4 text-lg font-semibold">Edit site</h2>
      <ProjectForm project={project} />
    </div>
  );
}
