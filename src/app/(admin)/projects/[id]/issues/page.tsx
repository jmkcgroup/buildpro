import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { getIssuesByProject } from "@/data/issues";
import { IssueList } from "@/components/issues/issue-list";

export default async function ProjectIssuesPage({ params }: PageProps<"/projects/[id]/issues">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <IssueList issues={getIssuesByProject(project.id)} />;
}
