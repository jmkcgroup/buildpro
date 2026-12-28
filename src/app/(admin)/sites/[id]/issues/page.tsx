import { notFound } from "next/navigation";
import { getIssues, getProject } from "@/lib/strapi";
import { SiteIssues } from "@/components/projects/site-details";

export default async function ProjectIssuesPage({ params }: PageProps<"/sites/[id]/issues">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return <SiteIssues project={project} issues={(await getIssues()).filter((i) => i.projectId === project.id)} />;
}
