import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { SiteBlocks } from "@/components/projects/site-details";

export default async function Page({ params }: PageProps<"/sites/[id]/blocks">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  return <SiteBlocks project={project} />;
}
