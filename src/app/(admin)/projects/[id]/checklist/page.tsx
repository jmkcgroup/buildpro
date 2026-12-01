import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { getChecklistsByProject } from "@/data/checklists";
import { ChecklistBoard } from "@/components/checklists/checklist-board";

export default async function ProjectChecklistPage({ params }: PageProps<"/projects/[id]/checklist">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return <ChecklistBoard checklists={getChecklistsByProject(project.id)} />;
}
