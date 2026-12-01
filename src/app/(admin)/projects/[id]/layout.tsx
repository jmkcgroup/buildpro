import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProject, projects } from "@/data/projects";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectTabs } from "@/components/projects/project-tabs";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: LayoutProps<"/projects/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getProject(id)?.name ?? "Project" };
}

// Project detail ka frame: header + tabs. Har tab ka content niche children mein.
export default async function ProjectLayout({ children, params }: LayoutProps<"/projects/[id]">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  return (
    <div className="space-y-5">
      <ProjectHeader project={project} />
      <ProjectTabs projectId={project.id} openIssues={project.openIssues} />
      <div>{children}</div>
    </div>
  );
}
