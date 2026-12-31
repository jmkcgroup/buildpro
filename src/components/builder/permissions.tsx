"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import { ACTIONS, SCOPES, type Module, type Role, type Rule } from "@/lib/builder-types";
import { FlowAccess, FLOW_ACCESS_ROLES, OPT_IN_ROLES } from "./flow-access";
import { PageAccess } from "./page-access";
import { check, Err, input, useSave } from "./ui";

type Draft = Pick<Rule, "actions" | "scope" | "fieldAccess">;

export function Permissions({ modules, roles, rules }: { modules: Module[]; roles: Role[]; rules: Rule[] }) {
  const list = roles.filter((r) => r.type !== "superadmin" && r.active);
  const [role, setRole] = useState(list[0]?.id ?? 0);
  const current = list.find((r) => r.id === role);
  const type = current?.type;
  return (
    <>
      <PageHeader title="Permissions" description="Choose a role, then choose what it can do." />
      <div className="mb-4 flex flex-wrap gap-2">
        {list.map((r) => (
          <button key={r.id} onClick={() => setRole(r.id)} className={buttonStyles("outline", r.id === role ? "border-primary text-primary" : "")}>{r.name}</button>
        ))}
        <Link href="/masters/access-roles" className={buttonStyles("outline")}>+ New role</Link>
      </div>
      {modules.length === 0 ? (
        <Card><p className="py-8 text-center text-sm text-muted">No modules yet. Make one in Modules & Fields.</p></Card>
      ) : (
        <Matrix key={role} role={role} modules={modules.filter((m) => m.active)} rules={rules.filter((r) => r.role === role)} />
      )}
      {type && (current.custom || FLOW_ACCESS_ROLES.includes(type)) && <FlowAccess key={`flow-${type}`} role={type} custom={current.custom || OPT_IN_ROLES.includes(type)} />}
      {type && <PageAccess key={type} role={type} />}
    </>
  );
}

function Matrix({ role, modules, rules }: { role: number; modules: Module[]; rules: Rule[] }) {
  const { save, error, pending } = useSave();
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState("");
  const [draft, setDraft] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(modules.map((m) => {
      const r = rules.find((x) => x.module === m.id);
      return [m.id, { actions: r?.actions ?? [], scope: r?.scope ?? "all", fieldAccess: r?.fieldAccess ?? {} }];
    })),
  );
  const set = (id: string, change: Partial<Draft>) => { setSaved(false); setDraft((d) => ({ ...d, [id]: { ...d[id], ...change } })); };

  function toggle(m: Module, action: string, on: boolean) {
    const rule = draft[m.id];
    let actions = on ? [...rule.actions, action] : rule.actions.filter((a) => a !== action);
    if (on && !actions.includes("view")) actions = [...actions, "view"];
    if (!on && action === "view") actions = [];
    // the first time a module is allowed, its fields become visible; hide what you need to
    const first = on && !rule.actions.length && !Object.keys(rule.fieldAccess).length;
    set(m.id, { actions, ...(first && { fieldAccess: Object.fromEntries(m.fields.map((f) => [f.key, "view"])) }) });
  }

  return (
    <>
      <Err text={error} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="py-2">Module</th>{ACTIONS.map((a) => <th key={a} className="px-2 capitalize">{a}</th>)}<th>Which records</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {modules.map((m) => {
                const rule = draft[m.id];
                const hasSite = m.fields.some((f) => f.type === "site" && f.active);
                return (
                  <Fragment key={m.id}>
                    <tr>
                      <td className="py-3">
                        <button className="flex items-center gap-1 font-semibold" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? "" : m.id)}>
                          {open === m.id ? <ChevronDown size={15} /> : <ChevronRight size={15} />} {m.name}
                        </button>
                      </td>
                      {ACTIONS.map((a) => (
                        <td key={a} className="px-2"><input type="checkbox" className={check} aria-label={`${m.name} ${a}`} checked={rule.actions.includes(a)} onChange={(e) => toggle(m, a, e.target.checked)} /></td>
                      ))}
                      <td>
                        <select aria-label="Which records" className={`${input} min-w-40`} value={rule.scope} onChange={(e) => set(m.id, { scope: e.target.value })}>
                          {Object.entries(SCOPES).filter(([k]) => k !== "own-sites" || hasSite).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </td>
                    </tr>
                    {open === m.id && (
                      <tr>
                        <td colSpan={7} className="pb-4">
                          <table className="w-full max-w-xl text-sm">
                            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Field</th><th>Hidden</th><th>View</th><th>Edit</th></tr></thead>
                            <tbody className="divide-y divide-border">
                              {m.fields.filter((f) => f.active).map((f) => (
                                <tr key={f.id}>
                                  <td className="py-2">{f.label}{f.required && " *"}</td>
                                  {["hidden", "view", "edit"].map((level) => (
                                    <td key={level}><input type="radio" className={check} name={`${m.id}-${f.key}`} aria-label={`${f.label} ${level}`} checked={(rule.fieldAccess[f.key] ?? "hidden") === level} onChange={() => set(m.id, { fieldAccess: { ...rule.fieldAccess, [f.key]: level } })} /></td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="mt-4 flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-muted">Saved</span>}
        <button disabled={pending} className={buttonStyles("primary")} onClick={() => save("rules", { role, rules: modules.map((m) => ({ module: m.id, ...draft[m.id] })) }, () => setSaved(true))}>Save</button>
      </div>
    </>
  );
}
