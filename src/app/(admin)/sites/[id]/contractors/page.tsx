import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { SiteContractors } from "@/components/projects/site-details";

export default async function Page({ params }: PageProps<"/sites/[id]/contractors">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  return <SiteContractors project={project} />;
}
