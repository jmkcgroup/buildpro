import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { ProjectReport } from "@/components/projects/report/project-report";

export default async function ProjectReportPage({ params }: PageProps<"/projects/[id]/report">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <ProjectReport project={project} />;
}
