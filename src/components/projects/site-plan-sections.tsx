"use client";

import Link from "next/link";
import { useState } from "react";
import { FileText, Plus, Trash2, Upload, X } from "lucide-react";
import { useMaster } from "@/lib/masters";
import { useChecklistTemplates } from "@/lib/checklist-templates";
import { cn } from "@/lib/utils";

// New Site form ke extra sections: team roles, checklists, documents, stock plan.
export type TeamPick = Record<string, string[]>; // role -> member names
export type ExtraPoint = { id: string; text: string; role: string };
export type SiteDoc = { id: string; name: string; size: number; category: string; file?: File }; // file sirf abhi chuni hui (save nahi hoti)
export type MaterialRow = { id: string; material: string; qty: string };

export const inputClass =
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none transition-colors focus:border-primary";

const uid = () => Math.random().toString(36).slice(2, 9);
export const isSafetyRole = (r: string) => /safety|quality/i.test(r);

function Check({ on }: { on: boolean }) {
  return <span className={cn("h-4 w-4 shrink-0 rounded border", on ? "border-primary bg-primary" : "border-border")} />;
}

// ---------- Team (in-house / safety & quality) ----------
// Role tick karo -> us role ke members ka dropdown; ek role me multiple log add ho sakte hain
export function TeamRoles({ safety, value, onChange }: { safety?: boolean; value: TeamPick; onChange: (v: TeamPick) => void }) {
  const [roles] = useMaster("roles");
  const [team] = useMaster("team");
  const list = roles.map((r) => r.name).filter((r) => isSafetyRole(r) === !!safety);

  const toggle = (role: string) => {
    const next = { ...value };
    if (role in next) delete next[role];
    else next[role] = [];
    onChange(next);
  };
  const setPeople = (role: string, people: string[]) => onChange({ ...value, [role]: people });

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {list.map((role) => {
        const on = role in value;
        const picked = value[role] ?? [];
        const options = team.filter((m) => m.role === role && !picked.includes(m.name));
        return (
          <div key={role} className={cn("rounded-xl border p-3 transition-colors", on ? "border-primary bg-primary-soft" : "border-border")}>
            <button type="button" onClick={() => toggle(role)} className="flex w-full items-center gap-3 text-left">
              <Check on={on} />
              <span className="text-sm font-medium">{role}</span>
              {on && <span className="ml-auto text-xs text-muted">{picked.length} selected</span>}
            </button>
            {on && (
              <div className="mt-3 space-y-2">
                {picked.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {picked.map((n) => (
                      <span key={n} className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs">
                        {n}
                        <button type="button" aria-label={`Remove ${n}`} onClick={() => setPeople(role, picked.filter((x) => x !== n))}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {team.some((m) => m.role === role) ? (
                  options.length > 0 && (
                    <select value="" onChange={(e) => e.target.value && setPeople(role, [...picked, e.target.value])} className={inputClass}>
                      <option value="">Select {role.toLowerCase()}…</option>
                      {options.map((m) => (
                        <option key={m.id} value={m.name}>{m.name}</option>
                      ))}
                    </select>
                  )
                ) : (
                  <p className="text-xs text-muted">
                    No {role} in master. <Link href="/masters/team" className="text-primary underline">Add in In-house Team</Link>
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Checklists ----------
// Saved templates me se chuno + is site ke liye extra points
export function ChecklistPicker({
  ids, onIds, points, onPoints,
}: { ids: string[]; onIds: (v: string[]) => void; points: ExtraPoint[]; onPoints: (v: ExtraPoint[]) => void }) {
  const { items } = useChecklistTemplates();
  const [roles] = useMaster("roles");
  const [text, setText] = useState("");
  const [role, setRole] = useState("");

  function add() {
    if (!text.trim() || !role) return;
    onPoints([...points, { id: uid(), text: text.trim(), role }]);
    setText("");
  }

  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((t) => {
          const on = ids.includes(t.id);
          return (
            <button
              type="button"
              key={t.id}
              onClick={() => onIds(on ? ids.filter((x) => x !== t.id) : [...ids, t.id])}
              className={cn("flex items-center gap-3 rounded-xl border p-3 text-left transition-colors", on ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-muted")}
            >
              <Check on={on} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{t.title}</span>
                <span className="block text-xs text-muted">{t.type} · {t.frequency} · {t.points.length} points</span>
              </span>
              {t.mandatory && <span className="ml-auto shrink-0 rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">Mandatory</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        Need a new template? <Link href="/safety-quality/checklists" className="text-primary underline">Open checklist builder</Link>
      </p>

      <p className="mb-2 mt-5 text-sm font-medium">Site-specific points</p>
      {points.length > 0 && (
        <ul className="mb-3 divide-y divide-border rounded-xl border border-border">
          {points.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="flex-1">{p.text}</span>
              <span className="text-xs text-muted">{p.role}</span>
              <button type="button" aria-label="Remove point" onClick={() => onPoints(points.filter((x) => x.id !== p.id))} className="text-muted hover:text-danger">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Soil test report verified" className={inputClass} />
        <select value={role} onChange={(e) => setRole(e.target.value)} className={cn(inputClass, "sm:w-56")}>
          <option value="">Responsible role…</option>
          {roles.map((r) => (
            <option key={r.id} value={r.name}>{r.name}</option>
          ))}
        </select>
        <button type="button" onClick={add} className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-surface-muted">
          <Plus size={16} /> Add
        </button>
      </div>
    </>
  );
}

// ---------- Documents ----------
const docCategories = ["Design plan", "Floor plan", "Plot layout", "Approval / NOC", "Site photo", "Other"];

export function DocumentPicker({ docs, onChange }: { docs: SiteDoc[]; onChange: (v: SiteDoc[]) => void }) {
  function addFiles(files: FileList | null) {
    if (!files) return;
    onChange([...docs, ...Array.from(files).map((file) => ({ id: uid(), name: file.name, size: file.size, file, category: file.type.startsWith("image/") ? "Site photo" : "Design plan" }))]);
  }

  return (
    <>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted hover:bg-surface-muted">
        <Upload size={20} />
        <span><span className="font-medium text-foreground">Click to upload</span> design plans, drawings, scanned papers or photos</span>
        <span className="text-xs">PDF, images, DWG · multiple files allowed</span>
        <input type="file" multiple accept=".pdf,.dwg,.dxf,image/*" className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      </label>

      {docs.length > 0 && (
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-3 py-2">
              <FileText size={18} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{d.name}</span>
                <span className="block text-xs text-muted">{(d.size / 1024 / 1024).toFixed(2)} MB</span>
              </span>
              <select
                value={d.category}
                onChange={(e) => onChange(docs.map((x) => (x.id === d.id ? { ...x, category: e.target.value } : x)))}
                className={cn(inputClass, "h-9 w-40")}
              >
                {docCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
              <button type="button" aria-label="Remove file" onClick={() => onChange(docs.filter((x) => x.id !== d.id))} className="text-muted hover:text-danger">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// ---------- Stock plan ----------
export function MaterialPlan({ rows, onChange }: { rows: MaterialRow[]; onChange: (v: MaterialRow[]) => void }) {
  const [materials] = useMaster("materials");
  const unitOf = (name: string) => materials.find((m) => m.name === name)?.unit ?? "";
  const update = (id: string, patch: Partial<MaterialRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <>
      {rows.length > 0 && (
        <div className="mb-3 space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center gap-2">
              <select value={r.material} onChange={(e) => update(r.id, { material: e.target.value })} className={inputClass}>
                <option value="">Select material…</option>
                {materials.filter((m) => m.name === r.material || !rows.some((x) => x.material === m.name)).map((m) => (
                  <option key={m.id} value={m.name}>{m.name}</option>
                ))}
              </select>
              <input type="number" min={0} value={r.qty} onChange={(e) => update(r.id, { qty: e.target.value })} placeholder="Qty" className={cn(inputClass, "w-32")} />
              <span className="w-16 shrink-0 text-sm text-muted">{unitOf(r.material)}</span>
              <button type="button" aria-label="Remove row" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="text-muted hover:text-danger">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => onChange([...rows, { id: uid(), material: "", qty: "" }])} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-surface-muted">
          <Plus size={16} /> Add material
        </button>
        <span className="text-xs text-muted">
          Missing a material? <Link href="/masters/materials" className="text-primary underline">Add in Materials master</Link>
        </span>
      </div>
    </>
  );
}
