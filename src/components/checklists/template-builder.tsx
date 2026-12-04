"use client";

import { useState } from "react";
import { Camera, ClipboardList, Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useMaster } from "@/lib/masters";
import {
  frequencies, templateTypes, useChecklistTemplates,
  type ChecklistPoint, type ChecklistTemplate,
} from "@/lib/checklist-templates";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputCls = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
const uid = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

// Left: templates list (role filter ke saath). Right: selected template ka editor.
export function TemplateBuilder() {
  const { items, save, reset } = useChecklistTemplates();
  const [roles] = useMaster("roles");
  const [selectedId, setSelectedId] = useState<string>();
  const [role, setRole] = useState("");
  const [query, setQuery] = useState("");

  const forRole = (t: ChecklistTemplate) => (role ? t.points.filter((pt) => pt.role === role) : t.points);
  const visible = items.filter((t) => t.title.toLowerCase().includes(query.trim().toLowerCase()) && (!role || forRole(t).length > 0));
  const selected = items.find((t) => t.id === selectedId) ?? visible[0];

  const update = (t: ChecklistTemplate) => save(items.map((x) => (x.id === t.id ? t : x)));

  function add(copyOf?: ChecklistTemplate) {
    const t: ChecklistTemplate = copyOf
      ? { ...copyOf, id: uid(), title: `${copyOf.title} (copy)`, points: copyOf.points.map((pt) => ({ ...pt, id: uid() })) }
      : { id: uid(), title: "New checklist", type: "Quality", workType: "", frequency: "Per stage", mandatory: false, points: [] };
    save([t, ...items]);
    setSelectedId(t.id);
    setRole("");
  }

  function remove(t: ChecklistTemplate) {
    if (confirm(`Delete checklist "${t.title}"?`)) save(items.filter((x) => x.id !== t.id));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <Card className="h-fit">
        <CardTitle
          title={`Checklists (${items.length})`}
          action={
            <div className="flex gap-2">
              <button onClick={() => confirm("Reset to default checklists? Your changes will be lost.") && reset()} className={buttonStyles("outline")} title="Reset to default"><RotateCcw size={15} /></button>
              <button onClick={() => add()} className={buttonStyles("primary")}><Plus size={16} /> New</button>
            </div>
          }
        />
        <label className="mb-1 block text-xs font-medium text-muted">View as role</label>
        <select value={role} onChange={(e) => setRole(e.target.value)} className={cn(inputCls, "mb-2")}>
          <option value="">All roles</option>
          {roles.map((r) => <option key={r.id}>{r.name}</option>)}
        </select>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search checklists…" className={cn(inputCls, "mb-3")} />

        <div className="space-y-1">
          {visible.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedId(t.id)}
              className={cn("w-full rounded-xl px-3 py-2.5 text-left transition-colors", t.id === selected?.id ? "bg-primary-soft" : "hover:bg-surface-muted")}
            >
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <span className="truncate">{t.title}</span>
                {t.mandatory && <span className="shrink-0 rounded-full bg-danger/10 px-1.5 text-[10px] font-semibold text-danger">Mandatory</span>}
              </p>
              <p className="truncate text-xs text-muted">
                {[t.type, t.frequency, t.workType].filter(Boolean).join(" · ")} · {forRole(t).length} {role ? `for ${role}` : "points"}
              </p>
            </button>
          ))}
          {visible.length === 0 && <p className="py-8 text-center text-sm text-muted">{role ? `No checklist points for ${role}.` : "No checklists yet."}</p>}
        </div>
      </Card>

      {selected ? (
        <TemplateEditor key={selected.id} template={selected} role={role} onChange={update} onCopy={() => add(selected)} onDelete={() => remove(selected)} />
      ) : (
        <Card className="grid place-items-center py-20 text-center text-sm text-muted">
          <ClipboardList className="mb-2" size={28} />
          Create a checklist with “New”.
        </Card>
      )}
    </div>
  );
}

function TemplateEditor({ template: t, role, onChange, onCopy, onDelete }: {
  template: ChecklistTemplate; role: string; onChange: (t: ChecklistTemplate) => void; onCopy: () => void; onDelete: () => void;
}) {
  const [roles] = useMaster("roles");
  const [workTypes] = useMaster("block-types");
  const [draft, setDraft] = useState({ text: "", role: role, photo: false, required: true });

  const set = (patch: Partial<ChecklistTemplate>) => onChange({ ...t, ...patch });
  const setPoint = (id: string, patch: Partial<ChecklistPoint>) => set({ points: t.points.map((pt) => (pt.id === id ? { ...pt, ...patch } : pt)) });

  function addPoint() {
    if (!draft.text.trim() || !draft.role) return;
    set({ points: [...t.points, { id: uid(), text: draft.text.trim(), role: draft.role, photo: draft.photo, required: draft.required }] });
    setDraft({ ...draft, text: "", photo: false, required: true }); // role wahi rehta hai, jaldi-jaldi points dalne ke liye
  }

  // Kaunse role ke kitne points
  const byRole = Object.entries(t.points.reduce<Record<string, number>>((acc, pt) => ({ ...acc, [pt.role]: (acc[pt.role] ?? 0) + 1 }), {}));

  return (
    <Card>
      <div className="mb-4 flex items-start gap-3">
        <input
          value={t.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Checklist title, e.g. Parking"
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-lg font-semibold outline-none hover:border-border focus:border-primary"
        />
        <button onClick={onCopy} className={buttonStyles("outline")} title="Duplicate"><Copy size={15} /></button>
        <button onClick={onDelete} className={buttonStyles("outline", "hover:text-danger")} title="Delete checklist"><Trash2 size={15} /></button>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Field label="Type">
          <select value={t.type} onChange={(e) => set({ type: e.target.value as ChecklistTemplate["type"] })} className={inputCls}>
            {templateTypes.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Work type (optional)">
          <select value={t.workType} onChange={(e) => set({ workType: e.target.value })} className={inputCls}>
            <option value="">Any</option>
            {workTypes.map((w) => <option key={w.id}>{w.name}</option>)}
          </select>
        </Field>
        <Field label="Frequency">
          <select value={t.frequency} onChange={(e) => set({ frequency: e.target.value as ChecklistTemplate["frequency"] })} className={inputCls}>
            {frequencies.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
      </div>

      {/* Mandatory switch */}
      <button
        onClick={() => set({ mandatory: !t.mandatory })}
        aria-pressed={t.mandatory}
        className={cn("mb-5 flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors", t.mandatory ? "border-danger/40 bg-danger/5" : "border-border hover:bg-surface-muted")}
      >
        <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", t.mandatory ? "bg-danger" : "bg-border")}>
          <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", t.mandatory ? "left-[18px]" : "left-0.5")} />
        </span>
        <span className="text-sm">
          <b>Mandatory checklist</b>
          <span className="block text-xs text-muted">
            {t.mandatory
              ? `Every site${t.workType ? ` with ${t.workType} work` : ""} must submit it ${t.frequency === "Daily" ? "every day" : t.frequency === "Weekly" ? "every week" : t.frequency === "Per stage" ? "before each stage closes" : "once"}. Missing ones show up on Inspections.`
              : "Optional — sites fill it only when needed."}
          </span>
        </span>
      </button>

      {byRole.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {byRole.map(([r, n]) => (
            <span key={r} className={cn("rounded-full px-2.5 py-1 text-xs font-medium", r === role ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted")}>
              {r} · {n}
            </span>
          ))}
        </div>
      )}

      <div className="divide-y divide-border rounded-xl border border-border">
        {t.points.map((pt, i) => (
          <div key={pt.id} className={cn("flex flex-wrap items-center gap-2 px-3 py-2 sm:flex-nowrap", role && pt.role !== role && "opacity-40")}>
            <span className="w-5 shrink-0 text-xs text-muted">{i + 1}.</span>
            <input value={pt.text} onChange={(e) => setPoint(pt.id, { text: e.target.value })} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            <RoleSelect roles={roles} value={pt.role} onChange={(v) => setPoint(pt.id, { role: v })} className="sm:w-44" />
            <RequiredToggle on={pt.required} onClick={() => setPoint(pt.id, { required: !pt.required })} />
            <PhotoToggle on={pt.photo} onClick={() => setPoint(pt.id, { photo: !pt.photo })} />
            <button onClick={() => set({ points: t.points.filter((x) => x.id !== pt.id) })} title="Remove point" className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-danger">
              <Trash2 size={15} />
            </button>
          </div>
        ))}

        {/* + Add point */}
        <div className="flex flex-wrap items-center gap-2 bg-surface-muted/50 px-3 py-2 sm:flex-nowrap">
          <Plus size={16} className="shrink-0 text-primary" />
          <input
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && addPoint()}
            placeholder="Add a checklist point…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <RoleSelect roles={roles} value={draft.role} onChange={(v) => setDraft({ ...draft, role: v })} className="sm:w-44" />
          <RequiredToggle on={draft.required} onClick={() => setDraft({ ...draft, required: !draft.required })} />
          <PhotoToggle on={draft.photo} onClick={() => setDraft({ ...draft, photo: !draft.photo })} />
          <button onClick={addPoint} disabled={!draft.text.trim() || !draft.role} className={cn(buttonStyles("primary"), "disabled:opacity-50")}>Add</button>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">
        Each point goes to one role — that role only sees its own points. <b className="text-danger">*</b> = required point (can&apos;t submit without it; a fail rejects the checklist). <Camera size={12} className="inline" /> = photo required.
      </p>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function RoleSelect({ roles, value, onChange, className }: { roles: { id: string; name: string }[]; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "h-8 w-full text-xs", className)}>
      <option value="">Role…</option>
      {roles.map((r) => <option key={r.id}>{r.name}</option>)}
      {value && !roles.some((r) => r.name === value) && <option>{value}</option>}
    </select>
  );
}

function RequiredToggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={on ? "Required point" : "Optional point"}
      aria-pressed={on}
      className={cn("h-8 w-8 rounded-lg text-base font-bold", on ? "bg-danger/10 text-danger" : "text-muted hover:bg-surface-muted")}
    >
      *
    </button>
  );
}

function PhotoToggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={on ? "Photo required" : "Photo not required"}
      aria-pressed={on}
      className={cn("rounded-lg p-2", on ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-muted")}
    >
      <Camera size={15} />
    </button>
  );
}
