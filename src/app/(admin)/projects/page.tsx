import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import { ProjectsBrowser } from "@/components/projects/projects-browser";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="All construction projects, their stage, progress and health."
        actions={
          <Link href="/projects/new" className={buttonStyles("primary")}>
            <Plus size={16} /> New Project
          </Link>
        }
      />
      <ProjectsBrowser />
    </>
  );
}
