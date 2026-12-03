import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { SiteTeam } from "@/components/projects/site-details";

export default async function Page({ params }: PageProps<"/sites/[id]/team">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  return <SiteTeam project={project} />;
}
