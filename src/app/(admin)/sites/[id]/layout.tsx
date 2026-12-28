import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectTabs } from "@/components/projects/project-tabs";

export async function generateMetadata({ params }: LayoutProps<"/sites/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getProject(id))?.name ?? "Site" };
}

// Project detail frame: header + tabs. Each tab's content goes below in children.
export default async function ProjectLayout({ children, params }: LayoutProps<"/sites/[id]">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return (
    <div className="space-y-5">
      <ProjectHeader project={project} />
      <ProjectTabs projectId={project.id} openIssues={project.openIssues} />
      <div>{children}</div>
    </div>
  );
}
