import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Users & Roles" };

export default function UsersPage() {
  return (
    <>
      <PageHeader title="Users & Roles" description="Manage users and their roles." />
      <ComingSoon step="Step 10" features={["Users list","Roles & permissions","Add / edit user"]} />
    </>
  );
}
