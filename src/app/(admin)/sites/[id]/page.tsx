import { notFound } from "next/navigation";
import { getChecklists } from "@/lib/checklists";
import { getIssues, getProject } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";
import { ProjectOverview } from "@/components/projects/project-overview";
import { SiteRecords } from "@/components/projects/site-records";

export default async function ProjectOverviewPage({ params }: PageProps<"/sites/[id]">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const [issues, checklists, { workers }] = await Promise.all([getIssues(), getChecklists(), getWorkforce()]);
  const recent = issues
    .filter((i) => i.projectId === project.id && (i.status === "open" || i.status === "in-progress"))
    .sort((a, b) => b.raisedOn.localeCompare(a.raisedOn))
    .slice(0, 4);
  const stats = {
    checklistPending: checklists.filter((c) => c.projectId === project.id && c.status === "pending").length,
    workersToday: workers.filter((w) => w.projectId === project.id && w.status !== "absent").length,
  };

  return (
    <>
      <ProjectOverview project={project} recent={recent} stats={stats} />
      <SiteRecords slug={project.id} />
    </>
  );
}
