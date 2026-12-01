import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { ProjectStages } from "@/components/projects/project-stages";

export default async function ProjectStagesPage({ params }: PageProps<"/projects/[id]/stages">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <ProjectStages project={project} />;
}
