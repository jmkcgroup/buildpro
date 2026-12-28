import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { ProjectStages } from "@/components/projects/project-stages";

export default async function ProjectStagesPage({ params }: PageProps<"/sites/[id]/stages">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return <ProjectStages project={project} />;
}
