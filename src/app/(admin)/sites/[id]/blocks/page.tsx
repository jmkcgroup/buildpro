import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { SiteBlocks } from "@/components/projects/site-details";

export default async function Page({ params }: PageProps<"/sites/[id]/blocks">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  return <SiteBlocks project={project} />;
}
