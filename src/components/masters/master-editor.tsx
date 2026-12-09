"use client";

import { useState } from "react";
import { Pencil, Plus, Repeat, RotateCcw, Trash2 } from "lucide-react";
import { masters, useMaster, type MasterField, type MasterItem, type MasterKey } from "@/lib/masters";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Mode = { type: "add" | "edit" | "replace"; item?: MasterItem };
const inputCls = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

// Ek master list: add / edit / replace / delete
export function MasterEditor({ listKey }: { listKey: MasterKey }) {
  const cfg = masters[listKey];
  const [items, save] = useMaster(listKey);
  const [mode, setMode] = useState<Mode | null>(null);
  const [query, setQuery] = useState("");

  const visible = items.filter((i) => i.name.toLowerCase().includes(query.trim().toLowerCase()));

  function submit(values: Record<string, string>) {
    if (mode?.type === "add") {
      save([{ ...values, id: `${Date.now()}`, name: values.name }, ...items]);
    } else if (mode?.item) {
      const old = mode.item;
      const note = mode.type === "replace" ? `Replaced ${old.name}` : old.note;
      // the id stays the same, so the new one shows wherever the old one was assigned
      save(items.map((i) => (i.id === old.id ? { ...i, ...values, name: values.name, ...(note ? { note } : {}) } : i)));
    }
    setMode(null);
  }

  function remove(item: MasterItem) {
    if (confirm(`Delete "${item.name}"?`)) save(items.filter((i) => i.id !== item.id));
  }

  function reset() {
    if (confirm(`Reset ${cfg.label} to the default list? Your changes will be lost.`)) save(cfg.defaults);
  }

  return (
    <Card>
      <CardTitle
        title={`${cfg.label} (${items.length})`}
        action={
          <div className="flex gap-2">
            <button onClick={reset} className={buttonStyles("outline")} title="Reset to default"><RotateCcw size={15} /></button>
            <button onClick={() => setMode({ type: "add" })} className={buttonStyles("primary")}><Plus size={16} /> Add</button>
          </div>
        }
      />
      <p className="-mt-2 mb-4 text-xs text-muted">{cfg.hint}</p>

      {mode && <ItemForm key={`${mode.type}-${mode.item?.id}`} fields={cfg.fields} mode={mode} singular={cfg.singular} onSave={submit} onCancel={() => setMode(null)} />}

      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${cfg.label.toLowerCase()}…`} className={cn(inputCls, "mb-3")} />

      <div className="divide-y divide-border">
        {visible.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{item.name}</p>
              <p className="truncate text-xs text-muted">
                {cfg.fields.slice(1).map((f) => item[f.name]).filter(Boolean).join(" · ")}
                {item.note && <span className="ml-2 rounded-full bg-info/10 px-2 py-0.5 text-[10px] font-medium text-info">{item.note}</span>}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <IconBtn title="Edit" onClick={() => setMode({ type: "edit", item })}><Pencil size={15} /></IconBtn>
              {cfg.replace && <IconBtn title="Replace with new person" onClick={() => setMode({ type: "replace", item })}><Repeat size={15} /></IconBtn>}
              <IconBtn title="Delete" danger onClick={() => remove(item)}><Trash2 size={15} /></IconBtn>
            </div>
          </div>
        ))}
        {visible.length === 0 && <p className="py-8 text-center text-sm text-muted">Nothing here yet.</p>}
      </div>
    </Card>
  );
}

function IconBtn({ title, danger, onClick, children }: { title: string; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} aria-label={title} className={cn("rounded-lg p-2 text-muted hover:bg-surface-muted", danger ? "hover:text-danger" : "hover:text-foreground")}>
      {children}
    </button>
  );
}

// Add / Edit / Replace form. On Replace the name is blank, the rest (role/trade) stays the same.
function ItemForm({ fields, mode, singular, onSave, onCancel }: { fields: MasterField[]; mode: Mode; singular: string; onSave: (v: Record<string, string>) => void; onCancel: () => void }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, mode.type === "replace" && f.name !== fields[1]?.name ? "" : (mode.item?.[f.name] ?? "")])),
  );
  const missing = fields.some((f) => !f.optional && !values[f.name]?.trim());
  const title = { add: `New ${singular}`, edit: `Edit ${mode.item?.name}`, replace: `Replace ${mode.item?.name} with` }[mode.type];

  return (
    <div className="mb-4 rounded-xl border border-primary/30 bg-primary-soft/40 p-4">
      <p className="mb-3 text-sm font-semibold">{title}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {fields.map((f, i) => (
          <label key={f.name} className="block">
            <span className="mb-1 block text-xs font-medium text-muted">{f.label}{f.optional && " (optional)"}</span>
            {f.from ? (
              <MasterSelect from={f.from} value={values[f.name]} onChange={(v) => setValues({ ...values, [f.name]: v })} />
            ) : (
              <input autoFocus={i === 0} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} className={inputCls} />
            )}
          </label>
        ))}
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button onClick={onCancel} className={buttonStyles("outline")}>Cancel</button>
        <button
          disabled={missing}
          onClick={() => onSave(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])))}
          className={cn(buttonStyles("primary"), "disabled:opacity-50")}
        >
          Save
        </button>
      </div>
    </div>
  );
}

// Dropdown that takes its options from another master list (e.g. Role -> Team Roles)
function MasterSelect({ from, value, onChange }: { from: MasterKey; value: string; onChange: (v: string) => void }) {
  const [options] = useMaster(from);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      <option value="">Select…</option>
      {options.map((o) => <option key={o.id}>{o.name}</option>)}
      {value && !options.some((o) => o.name === value) && <option>{value}</option>}
    </select>
  );
}
