"use client";

import Link from "next/link";
import { useChecklistTemplates } from "@/lib/checklist-templates";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// For each mandatory checklist: how many sites submitted, where it is missing.
// (Dummy: any submission of a site is counted by title match. In the backend this will use the frequency window.)
export function MandatoryCompliance({ submissions, sites }: { submissions: { title: string; projectId: string }[]; sites: { id: string; name: string }[] }) {
  const { items } = useChecklistTemplates();
  const mandatory = items.filter((t) => t.mandatory);

  return (
    <Card>
      <CardTitle title="Mandatory checklists" action={<Link href="/masters/checklist-templates" className="text-xs font-medium text-primary hover:underline">Manage</Link>} />
      {mandatory.length === 0 ? (
        <p className="text-sm text-muted">None marked mandatory yet.</p>
      ) : (
        <ul className="space-y-4">
          {mandatory.map((t) => {
            const done = new Set(submissions.filter((s) => s.title.toLowerCase() === t.title.trim().toLowerCase()).map((s) => s.projectId));
            const missing = sites.filter((s) => !done.has(s.id));
            const pct = Math.round((done.size / sites.length) * 100);
            return (
              <li key={t.id}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{t.title}</span>
                  <span className="shrink-0 text-xs text-muted">{t.frequency} · {done.size}/{sites.length}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                  <div className={cn("h-full rounded-full", missing.length ? "bg-warning" : "bg-success")} style={{ width: `${pct}%` }} />
                </div>
                {missing.length > 0 && (
                  <p className="mt-1 truncate text-xs text-danger" title={missing.map((s) => s.name).join(", ")}>
                    Missing: {missing.map((s) => s.name).join(", ")}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
