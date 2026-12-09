"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { slug: "", label: "Overview" },
  { slug: "blocks", label: "Blocks & Work" },
  { slug: "team", label: "In-house Team" },
  { slug: "contractors", label: "Contractors" },
  { slug: "stages", label: "Stages" },
  { slug: "issues", label: "Issues" },
  { slug: "checklist", label: "Checklist" },
  { slug: "workforce", label: "Workforce" },
  { slug: "stock", label: "Stock" },
  { slug: "report", label: "Report" },
];

// Each tab has its own URL: /sites/[id], /sites/[id]/stages ...
export function ProjectTabs({ projectId, openIssues }: { projectId: string; openIssues: number }) {
  const pathname = usePathname();
  const base = `/sites/${projectId}`;

  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto border-b border-border print:hidden">
      {tabs.map((t) => {
        const href = t.slug ? `${base}/${t.slug}` : base;
        const active = t.slug ? pathname.startsWith(href) : pathname === base;
        return (
          <Link
            key={t.label}
            href={href}
            className={cn(
              "relative flex shrink-0 items-center gap-1.5 px-3 py-3 text-sm font-medium transition-colors",
              active ? "text-primary" : "text-muted hover:text-foreground",
            )}
          >
            {t.label}
            {t.slug === "issues" && openIssues > 0 && (
              <span className="rounded-full bg-danger/10 px-1.5 text-[11px] font-semibold text-danger">{openIssues}</span>
            )}
            {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
          </Link>
        );
      })}
    </nav>
  );
}
