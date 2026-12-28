import { notFound } from "next/navigation";
import { getProject } from "@/lib/strapi";
import { SiteStock } from "@/components/projects/site-stock";

export default async function Page({ params }: PageProps<"/sites/[id]/stock">) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  return <SiteStock project={project} />;
}
