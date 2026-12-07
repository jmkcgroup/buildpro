import { notFound } from "next/navigation";
import { getProject } from "@/data/projects";
import { SiteStock } from "@/components/projects/site-stock";

export default async function Page({ params }: PageProps<"/sites/[id]/stock">) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  return <SiteStock project={project} />;
}
