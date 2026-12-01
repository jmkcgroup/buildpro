import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { ProjectWorkforce } from "@/components/workforce/project-workforce";

export default async function ProjectWorkforcePage({ params }: PageProps<"/projects/[id]/workforce">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <ProjectWorkforce project={project} />;
}
