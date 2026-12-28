import type { Metadata } from "next";
import { ClipboardCheck, ShieldCheck } from "lucide-react";
import { getChecklists } from "@/lib/checklists";
import { getProjects } from "@/lib/strapi";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressRing } from "@/components/ui/progress-ring";
import { ChecklistBoard } from "@/components/checklists/checklist-board";
import { MandatoryCompliance } from "@/components/checklists/mandatory-compliance";
export const metadata: Metadata = { title: "Safety & Quality" };

export default async function SafetyQualityPage() {
  const [checklists, projects] = await Promise.all([getChecklists(), getProjects()]);
  const sites = projects.map((p) => ({ id: p.id, name: p.name }));
  const items = checklists.flatMap((c) => c.items);
  const checked = items.filter((i) => i.result !== "pending");
  const passRate = checked.length ? Math.round((checked.filter((i) => i.result === "ok").length / checked.length) * 100) : 0;
  const failed = checked.length - checked.filter((i) => i.result === "ok").length;

  const types = (["safety", "quality"] as const).map((t) => {
    const list = checklists.filter((c) => c.type === t);
    return { t, total: list.length, approved: list.filter((c) => c.status === "approved").length, pending: list.filter((c) => c.status === "pending").length };
  });

  // Pending approval: projects with the most first
  const pendingByProject = projects
    .map((p) => ({ name: p.name, n: checklists.filter((c) => c.projectId === p.id && c.status === "pending").length }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);

  return (
    <>
      <PageHeader title="Safety & Quality" description="Inspection checklists from every site, waiting for your review." />

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <ChecklistBoard checklists={checklists} showProject projectOptions={sites} />

        <div className="space-y-6">
          <MandatoryCompliance submissions={checklists.map((c) => ({ title: c.title, projectId: c.projectId }))} sites={sites} />

          <Card>
            <CardTitle title="Inspection pass rate" />
            <div className="flex items-center gap-4">
              <ProgressRing value={passRate} size={80} />
              <div className="text-sm">
                <p><b>{checked.length}</b> <span className="text-muted">items checked</span></p>
                <p className="text-danger"><b>{failed}</b> failed</p>
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle title="Safety vs Quality" />
            <div className="space-y-3">
              {types.map(({ t, total, approved, pending }) => {
                const Icon = t === "safety" ? ShieldCheck : ClipboardCheck;
                return (
                  <div key={t} className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${t === "safety" ? "bg-danger/10 text-danger" : "bg-info/10 text-info"}`}>
                      <Icon size={17} />
                    </span>
                    <div className="flex-1 text-sm">
                      <p className="font-medium capitalize">{t} <span className="text-muted">· {total}</span></p>
                      <p className="text-xs text-muted">{approved} approved · {pending} pending</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardTitle title="Pending approval by site" />
            <ul className="space-y-2 text-sm">
              {pendingByProject.map((r) => (
                <li key={r.name} className="flex items-center justify-between">
                  <span className="truncate">{r.name}</span>
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">{r.n}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
