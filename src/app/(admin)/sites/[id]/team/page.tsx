import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { SiteTeam } from "@/components/projects/site-details";

export default async function Page({ params }: PageProps<"/sites/[id]/team">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  return <SiteTeam project={project} />;
}
