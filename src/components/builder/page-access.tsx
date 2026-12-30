"use client";

import { useEffect, useState, useTransition } from "react";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { pageRules, savePageRules, type PageRule } from "@/lib/page-rules-actions";
import { check, Err } from "./ui";

const ACTS = ["view", "add", "edit"] as const;
// these two only open or close the page, there is nothing to add or edit through them
const VIEW_ONLY = ["reports", "documents"];

const NAMES: Record<string, string> = {
  issues: "Issues", checklists: "Safety & quality checklists", gate: "Gate pass, visitors & vehicles", "gate-control": "Gate control",
  requests: "Stock requests", stock: "Stock & material", workforce: "Workforce & attendance", contracts: "Contractors & billing",
  payroll: "Payroll", payments: "Payments & expenses", progress: "Progress & approvals", safety: "Safety", reports: "Reports", documents: "Documents",
};

const SITE = ["issues", "checklists", "gate", "requests", "stock", "workforce", "contracts", "reports", "documents"];
const AREAS: Record<string, string[]> = {
  "project-manager": [...SITE, "gate-control", "progress"],
  "assistant-pm": SITE,
  "senior-engineer": SITE,
  "junior-engineer": SITE,
  supervisor: ["issues", "workforce", "stock", "progress", "safety", "reports", "documents"],
  "quality-engineer": ["checklists", "issues", "reports", "documents"],
  "safety-engineer": ["checklists", "issues", "reports", "documents"],
  contractor: ["issues", "workforce", "requests", "payments", "documents"],
  "store-keeper": ["stock"],
  accountant: ["contracts", "payroll", "payments", "reports"],
  gatekeeper: ["gate", "workforce", "issues", "documents"],
};

export function PageAccess({ role }: { role: string }) {
  const [draft, setDraft] = useState<PageRule[] | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    pageRules(role).then((rules) => {
      if (!rules) return setError("Could not load the built-in page settings.");
      setDraft((AREAS[role] ?? []).map((area) => rules.find((r) => r.area === area) ?? { area, view: true, add: true, edit: true }));
    });
  }, [role]);

  if (!AREAS[role]) return null;

  // view off switches add and edit off; add or edit on switches view on
  function toggle(area: string, act: (typeof ACTS)[number], on: boolean) {
    setSaved(false);
    setDraft((d) => d!.map((r) => (r.area !== area ? r : act === "view" ? { ...r, view: on, add: on, edit: on } : { ...r, [act]: on, view: r.view || on })));
  }

  return (
    <section className="mt-6">
      <h2 className="text-base font-semibold">Built-in pages</h2>
      <p className="mb-3 text-sm text-muted">Untick to close a page or stop adding and editing for this role. The menu stays as it is.</p>
      <Err text={error} />
      {draft && (
        <>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr><th className="py-2">Pages</th>{ACTS.map((a) => <th key={a} className="px-2 capitalize">{a}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {draft.map((r) => (
                    <tr key={r.area}>
                      <td className="py-3 font-semibold">{NAMES[r.area]}</td>
                      {ACTS.map((a) => (
                        <td key={a} className="px-2">
                          {(a === "view" || !VIEW_ONLY.includes(r.area)) && (
                            <input type="checkbox" className={check} aria-label={`${NAMES[r.area]} ${a}`} checked={r[a]} onChange={(e) => toggle(r.area, a, e.target.checked)} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="mt-4 flex items-center justify-end gap-3">
            {saved && <span className="text-sm text-muted">Saved</span>}
            <button
              disabled={pending}
              className={buttonStyles("primary")}
              onClick={() => start(async () => {
                const result = await savePageRules(role, draft);
                setError(result.error ?? "");
                setSaved(!result.error);
              })}
            >
              Save pages
            </button>
          </div>
        </>
      )}
    </section>
  );
}
