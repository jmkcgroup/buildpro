import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { getChecklistsByProject } from "@/data/checklists";
import { SiteChecklists } from "@/components/projects/site-details";

export default async function ProjectChecklistPage({ params }: PageProps<"/sites/[id]/checklist">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <SiteChecklists project={project} checklists={getChecklistsByProject(project.id)} />;
}
