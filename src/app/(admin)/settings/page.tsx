import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ProfileSettings } from "@/components/settings/profile-settings";
import { PreferencesSettings } from "@/components/settings/preferences-settings";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Company details and your profile. Changes apply across the app on save." />
      <div className="space-y-5">
        <ProfileSettings />
        <PreferencesSettings />
      </div>
    </>
  );
}
