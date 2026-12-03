import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { getIssuesByProject } from "@/data/issues";
import { SiteIssues } from "@/components/projects/site-details";

export default async function ProjectIssuesPage({ params }: PageProps<"/sites/[id]/issues">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <SiteIssues project={project} issues={getIssuesByProject(project.id)} />;
}
