import { notFound } from "next/navigation";
import { getContractorData } from "@/lib/contractors";
import { getProject } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";
import { ProjectWorkforce } from "@/components/workforce/project-workforce";

export default async function ProjectWorkforcePage({ params }: PageProps<"/sites/[id]/workforce">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const [{ workers, replacements }, { contractors }] = await Promise.all([getWorkforce(), getContractorData()]);
  const assignments = contractors.flatMap((c) => c.projects.filter((p) => p.id === project.id).map((p) => ({ projectId: p.id, contractorId: c.id, behindSchedule: p.behind })));

  return (
    <ProjectWorkforce
      project={project}
      saved={workers.filter((w) => w.projectId === project.id)}
      assignments={assignments}
      replacements={replacements.filter((r) => r.projectId === project.id)}
    />
  );
}
