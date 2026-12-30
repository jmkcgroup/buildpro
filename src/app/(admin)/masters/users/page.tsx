import type { Metadata } from "next";
import { getBuilder } from "@/lib/builder";
import { Users } from "@/components/builder/users";

export const metadata: Metadata = { title: "Users" };

export default async function Page() {
  const { users, roles, sites, contractors } = await getBuilder();
  return <Users users={users} roles={roles} sites={sites} contractors={contractors} />;
}
