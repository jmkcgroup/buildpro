import { redirect } from "next/navigation";
import { getConfig } from "@/lib/builder";
import { RoleShell } from "@/components/builder/role-shell";
import { GrantedFlow } from "@/components/granted-flow";

// Only for roles made from the UI. Everything here comes from what the server allows this user.
export default async function RoleLayout({ children }: { children: React.ReactNode }) {
  const config = await getConfig();
  if (config?.user.superadmin) redirect("/dashboard");
  if (!config?.user.custom) redirect("/login");
  return (
    <RoleShell name={config.user.fullName} role={config.user.role} modules={config.modules.map((m) => ({ key: m.key, name: m.name }))}>
      {children}
      <GrantedFlow role={config.user.role} />
    </RoleShell>
  );
}
