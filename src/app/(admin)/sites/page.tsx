import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import { ProjectsBrowser } from "@/components/projects/projects-browser";

export const metadata: Metadata = { title: "Sites" };

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Sites"
        description="All construction sites, their stage, progress and health."
        actions={
          <Link href="/sites/new" className={buttonStyles("primary")}>
            <Plus size={16} /> New Site
          </Link>
        }
      />
      <ProjectsBrowser />
    </>
  );
}
