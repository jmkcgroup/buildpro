"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import { FIELD_TYPES, type Field, type Module } from "@/lib/builder-types";
import { check, Err, input, useSave } from "./ui";

const blank = { id: "", label: "", type: "short-text", required: false, showInList: true, active: true, options: "", target: "" };

export function Modules({ modules }: { modules: Module[] }) {
  const { save, error, pending } = useSave();
  const [selected, setSelected] = useState(modules[0]?.id ?? "");
  const [moduleForm, setModuleForm] = useState<{ id: string; name: string; active: boolean } | null>(null);
  const [field, setField] = useState<typeof blank | null>(null);
  const current = modules.find((m) => m.id === selected) ?? modules[0];

  const edit = (f: Field) => setField({ ...f, options: f.options.join(", ") });
  const move = (i: number, by: number) => {
    const ids = current.fields.map((f) => f.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    save("reorder", { module: current.id, ids });
  };

  return (
    <>
      <PageHeader
        title="Modules & Fields"
        description="Create a module and its fields. No code needed."
        actions={<button className={buttonStyles("primary")} onClick={() => setModuleForm({ id: "", name: "", active: true })}><Plus size={16} /> New module</button>}
      />
      <Err text={error} />
      {moduleForm && (
        <Card className="mb-4">
          <form
            className="flex flex-wrap items-center gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              save("module", moduleForm, (id) => { setModuleForm(null); if (id) setSelected(String(id)); });
            }}
          >
            <input autoFocus required aria-label="Module name" placeholder="Module name" value={moduleForm.name} onChange={(e) => setModuleForm({ ...moduleForm, name: e.target.value })} className={`${input} max-w-xs`} />
            {moduleForm.id && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className={check} checked={moduleForm.active} onChange={(e) => setModuleForm({ ...moduleForm, active: e.target.checked })} /> Active</label>
            )}
            <button disabled={pending} className={buttonStyles("primary")}>Save</button>
            <button type="button" className={buttonStyles("outline")} onClick={() => setModuleForm(null)}>Cancel</button>
          </form>
        </Card>
      )}

      {!current ? (
        <Card><p className="py-8 text-center text-sm text-muted">No modules yet. Press “New module”.</p></Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {modules.map((m) => (
              <button key={m.id} onClick={() => { setSelected(m.id); setField(null); }} className={buttonStyles("outline", m.id === current.id ? "border-primary text-primary" : "")}>
                {m.name}{!m.active && " (disabled)"}
              </button>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
            <Card>
              <CardTitle
                title={`${current.name} · ${current.fields.length} fields`}
                action={<button className="flex items-center gap-1 text-sm text-muted hover:text-foreground" onClick={() => setModuleForm({ id: current.id, name: current.name, active: current.active })}><Pencil size={14} /> Edit module</button>}
              />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted">
                    <tr><th className="py-2">Field</th><th>Type</th><th>Required</th><th>Show in list</th><th /></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {current.fields.map((f, i) => (
                      <tr key={f.id} className={f.active ? "" : "opacity-50"}>
                        <td className="py-2.5 font-medium">{f.label}{!f.active && " (disabled)"}</td>
                        <td>{FIELD_TYPES[f.type]}</td>
                        <td>{f.required ? "Yes" : "No"}</td>
                        <td>{f.showInList ? "Yes" : "No"}</td>
                        <td className="whitespace-nowrap text-right">
                          <button aria-label={`Move ${f.label} up`} disabled={!i || pending} onClick={() => move(i, -1)} className="p-1 text-muted disabled:opacity-30"><ArrowUp size={15} /></button>
                          <button aria-label={`Move ${f.label} down`} disabled={i === current.fields.length - 1 || pending} onClick={() => move(i, 1)} className="p-1 text-muted disabled:opacity-30"><ArrowDown size={15} /></button>
                          <button aria-label={`Edit ${f.label}`} onClick={() => edit(f)} className="p-1 text-muted"><Pencil size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!field && <button className="mt-3 text-sm font-medium text-primary" onClick={() => setField(blank)}>+ Add field</button>}
              {field && (
                <form
                  className="mt-4 grid gap-3 rounded-xl border border-primary/30 p-4 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save("field", { ...field, module: current.id, options: field.options.split(",") }, () => setField(null));
                  }}
                >
                  <input autoFocus required aria-label="Label" placeholder="Label" value={field.label} onChange={(e) => setField({ ...field, label: e.target.value })} className={input} />
                  <select aria-label="Type" value={field.type} disabled={!!field.id && current.records > 0} onChange={(e) => setField({ ...field, type: e.target.value })} className={input}>
                    {Object.entries(FIELD_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  {["dropdown", "multi-select"].includes(field.type) && (
                    <input required placeholder="Options, separated by commas" value={field.options} onChange={(e) => setField({ ...field, options: e.target.value })} className={`${input} sm:col-span-2`} />
                  )}
                  {field.type === "relation" && (
                    <select required aria-label="Related module" value={field.target} onChange={(e) => setField({ ...field, target: e.target.value })} className={`${input} sm:col-span-2`}>
                      <option value="">Related module…</option>
                      {modules.map((m) => <option key={m.key} value={m.key}>{m.name}</option>)}
                    </select>
                  )}
                  <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
                    {([["required", "Required"], ["showInList", "Show in list"], ["active", "Active"]] as const).map(([k, label]) => (
                      <label key={k} className="flex items-center gap-2"><input type="checkbox" className={check} checked={field[k]} onChange={(e) => setField({ ...field, [k]: e.target.checked })} /> {label}</label>
                    ))}
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <button disabled={pending} className={buttonStyles("primary")}>Save field</button>
                    <button type="button" className={buttonStyles("outline")} onClick={() => setField(null)}>Cancel</button>
                  </div>
                </form>
              )}
            </Card>
            <Card>
              <CardTitle title="Form preview" />
              <div className="space-y-4">
                {current.fields.filter((f) => f.active).map((f) => (
                  <label key={f.id} className="block text-sm">
                    <span className="mb-1.5 block">{f.label}{f.required && " *"}</span>
                    {f.type === "long-text" ? <textarea disabled className={`${input} h-20 py-2`} />
                      : ["dropdown", "multi-select", "site", "relation"].includes(f.type) ? <select disabled className={input}><option>Select {f.label.toLowerCase()}</option></select>
                      : f.type === "yes-no" ? <input type="checkbox" disabled className={check} />
                      : <input disabled className={input} placeholder={f.type === "currency" ? "₹" : f.type === "file" ? "Upload file" : f.type === "date" ? "dd/mm/yyyy" : ""} />}
                  </label>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
