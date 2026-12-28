import { notFound } from "next/navigation";
import { getChecklists } from "@/lib/checklists";
import { getIssues, getProject } from "@/lib/strapi";
import { ProjectReport } from "@/components/projects/report/project-report";

export default async function ProjectReportPage({ params }: PageProps<"/sites/[id]/report">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const [issues, checklists] = await Promise.all([getIssues(), getChecklists()]);

  return <ProjectReport project={project} issues={issues} checklists={checklists} />;
}
