import { redirect } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { FlowPanel } from "@/components/flow-panel";
import { PassSync } from "@/components/gate-pass/pass-sync";
import { getConfig } from "@/lib/builder";
import { getIssues, getMe } from "@/lib/strapi";

export default async function AdminLayout({ children }: LayoutProps<"/">) {
  const me = await getMe();
  if (me?.role !== "superadmin") redirect(me && (await getConfig())?.user.custom ? "/my" : "/login");
  // the menu must still open if issues cannot be read
  const openIssues = await getIssues().then((l) => l.filter((i) => i.status === "open").length).catch(() => undefined);
  return (
    <AdminShell openIssues={openIssues}>
      {children}
      <PassSync />
      <FlowPanel roles={["Super Admin"]} />
    </AdminShell>
  );
}
