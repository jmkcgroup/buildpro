import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Profile, company and notification preferences." />
      <ComingSoon step="Step 11" features={["My profile","Company details","Notification preferences"]} />
    </>
  );
}
