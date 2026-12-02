import type { Metadata } from "next";
import { sites } from "@/data/sites";
import { PageHeader } from "@/components/ui/page-header";
import { SitesBrowser } from "@/components/sites/sites-browser";

export const metadata: Metadata = { title: "Sites & Stages" };

export default function SitesPage() {
  return (
    <>
      <PageHeader title="Sites & Stages" description="Every block across all projects, grouped by construction stage." />
      <SitesBrowser sites={sites} />
    </>
  );
}
