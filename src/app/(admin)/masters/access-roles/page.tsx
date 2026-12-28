import type { Metadata } from "next";
import { getBuilder } from "@/lib/builder";
import { Roles } from "@/components/builder/roles";

export const metadata: Metadata = { title: "Login Roles" };

export default async function Page() {
  const { roles } = await getBuilder();
  return <Roles roles={roles} />;
}
