import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { ProjectOverview } from "@/components/projects/project-overview";

export default async function ProjectOverviewPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <ProjectOverview project={project} />;
}
