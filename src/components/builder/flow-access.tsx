"use client";

import { useEffect, useState, useTransition } from "react";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { pageRules, saveFlowRules, type PageRule } from "@/lib/page-rules-actions";
import { check, Err } from "./ui";

// Same defaults as the backend (superadmin-strapi/src/utils/pages.ts)
const ROWS = [
  { area: "flow-daily", name: "Daily report", add: ["contractor"], edit: ["contractor"] as string[] | null },
  { area: "flow-raise", name: "Raise issue", add: ["quality-engineer", "safety-engineer"], edit: null },
];
export const FLOW_ACCESS_ROLES = ["project-manager", "assistant-pm", "senior-engineer", "junior-engineer", "supervisor", "quality-engineer", "safety-engineer", "contractor", "store-keeper", "accountant", "gatekeeper"];
// these (and roles made from Login Roles) also need View, everything is off until ticked
export const OPT_IN_ROLES = ["store-keeper", "accountant", "gatekeeper"];

// custom: this role also needs View to see these in its dashboard
export function FlowAccess({ role, custom }: { role: string; custom?: boolean }) {
  const [draft, setDraft] = useState<PageRule[] | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    pageRules(role).then((rules) => {
      if (!rules) return setError("Could not load these permissions.");
      setDraft(ROWS.map((r) => rules.find((x) => x.area === r.area) ?? { area: r.area, view: !custom, add: r.add.includes(role), edit: !!r.edit?.includes(role) }));
    });
  }, [role]);

  const toggle = (area: string, act: "view" | "add" | "edit", on: boolean) => {
    setSaved(false);
    // view off switches add and edit off; add or edit on switches view on
    setDraft((d) => d!.map((r) => (r.area !== area ? r : act === "view" ? { ...r, view: on, add: on && r.add, edit: on && r.edit } : { ...r, [act]: on, view: r.view || on })));
  };

  return (
    <section className="mt-6">
      <h2 className="text-base font-semibold">Daily report and issues</h2>
      <p className="mb-3 text-sm text-muted">Tick to give this role the permission, untick to take it away.</p>
      <Err text={error} />
      {draft && (
        <>
          <Card>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted"><tr><th className="py-2">Work</th>{custom && <th className="px-2">View</th>}<th className="px-2">Add</th><th className="px-2">Edit</th></tr></thead>
              <tbody className="divide-y divide-border">
                {ROWS.map((row) => {
                  const rule = draft.find((r) => r.area === row.area)!;
                  return (
                    <tr key={row.area}>
                      <td className="py-3 font-semibold">{row.name}</td>
                      {custom && <td className="px-2"><input type="checkbox" className={check} aria-label={`${row.name} view`} checked={rule.view} onChange={(e) => toggle(row.area, "view", e.target.checked)} /></td>}
                      <td className="px-2"><input type="checkbox" className={check} aria-label={`${row.name} add`} checked={rule.add} onChange={(e) => toggle(row.area, "add", e.target.checked)} /></td>
                      <td className="px-2">{row.edit && <input type="checkbox" className={check} aria-label={`${row.name} edit`} checked={rule.edit} onChange={(e) => toggle(row.area, "edit", e.target.checked)} />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
          <div className="mt-4 flex items-center justify-end gap-3">
            {saved && <span className="text-sm text-muted">Saved</span>}
            <button disabled={pending} className={buttonStyles("primary")} onClick={() => start(async () => {
              const result = await saveFlowRules(role, draft);
              setError(result.error ?? "");
              setSaved(!result.error);
            })}>Save</button>
          </div>
        </>
      )}
    </section>
  );
}
