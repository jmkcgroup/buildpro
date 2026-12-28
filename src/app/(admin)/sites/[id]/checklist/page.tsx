import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { getChecklists } from "@/lib/checklists";
import { SiteChecklists } from "@/components/projects/site-details";

export default async function ProjectChecklistPage({ params }: PageProps<"/sites/[id]/checklist">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return <SiteChecklists project={project} checklists={(await getChecklists()).filter((c) => c.projectId === project.id)} />;
}
