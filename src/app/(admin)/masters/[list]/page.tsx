import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { masters, type MasterKey } from "@/lib/masters-config";
import { PageHeader } from "@/components/ui/page-header";
import { MasterEditor } from "@/components/masters/master-editor";

export function generateStaticParams() {
  return Object.keys(masters).filter((list) => list !== "stock-inventory").map((list) => ({ list }));
}

export async function generateMetadata({ params }: PageProps<"/masters/[list]">): Promise<Metadata> {
  const { list } = await params;
  return { title: masters[list as MasterKey]?.label ?? "Masters" };
}

// /masters/team, /masters/contractors, /masters/roles ... all from a single editor
export default async function Page({ params }: PageProps<"/masters/[list]">) {
  const { list } = await params;
  // Central stock belongs to the Stock Inventory dashboard: the Superadmin can only view it
  if (!(list in masters) || list === "stock-inventory") notFound();
  const key = list as MasterKey;
  return (
    <>
      <PageHeader title={masters[key].label} description="Add, edit, replace or delete. Other pages only show these options in their dropdowns." />
      <MasterEditor listKey={key} />
    </>
  );
}
