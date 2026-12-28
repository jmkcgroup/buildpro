import type { Metadata } from "next";
import { getBuilder } from "@/lib/builder";
import { Permissions } from "@/components/builder/permissions";

export const metadata: Metadata = { title: "Permissions" };

export default async function Page() {
  const { modules, roles, rules } = await getBuilder();
  return <Permissions modules={modules} roles={roles} rules={rules} />;
}
