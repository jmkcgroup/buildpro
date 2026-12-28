import type { Metadata } from "next";
import { getBuilder } from "@/lib/builder";
import { Modules } from "@/components/builder/modules";

export const metadata: Metadata = { title: "Modules & Fields" };

export default async function Page() {
  const { modules } = await getBuilder();
  return <Modules modules={modules} />;
}
