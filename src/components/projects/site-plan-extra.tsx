"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMaster, type MasterKey } from "@/lib/masters";
import { STAGES } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { inputClass } from "./site-plan-sections";

// Full plan for a New Site: site info, blocks, milestones, budget split, approvals, workforce, gate & safety.
type Row = { id: string } & Record<string, string>;
export type SitePlan = {
  address: string; mapLink: string; plotArea: string; plotUnit: string; projectType: string; client: string; rera: string;
  blocks: Row[];
  milestones: Record<string, string>;
  budget: Record<string, string>;
  approvals: Row[];
  workforce: Row[];
  gates: string; timeFrom: string; timeTo: string;
  contacts: Row[];
};
type Patch = (p: Partial<SitePlan>) => void;

export const emptyPlan: SitePlan = {
  address: "", mapLink: "", plotArea: "", plotUnit: "sq ft", projectType: "", client: "", rera: "",
  blocks: [], milestones: {}, budget: {}, approvals: [], workforce: [],
  gates: "1", timeFrom: "08:00", timeTo: "18:00", contacts: [],
};

export const budgetHeads = ["Material", "Labour", "Contractor", "Misc"];
const approvalStatus = ["Not applied", "Applied", "Approved", "Rejected"];

// Error if any row has an empty cell (except optional cells)

export function validatePlan(p: SitePlan, start: string, target: string, budgetCr: string) {
  const e: Record<string, string> = {};
  // Everything optional: error only if filled-in values are invalid
  const bad = Object.values(p.milestones).some((d) => d && ((start && d < start) || (target && d > target)));
  if (bad) e.milestones = "Milestone dates must be between start and target date";
  const split = budgetHeads.reduce((s, h) => s + (Number(p.budget[h]) || 0), 0);
  if (budgetCr && split > Number(budgetCr)) e.budget = `Split (₹${split} Cr) is more than total budget`;
  return e;
}

function Label({ text, children, className }: { text: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium">{text}</span>
      {children}
    </label>
  );
}

function MasterOptions({ from }: { from: MasterKey }) {
  const [items] = useMaster(from);
  return <>{items.map((i) => <option key={i.id} value={i.name}>{i.name}</option>)}</>;
}

export const Err = ({ msg }: { msg?: string }) => (msg ? <p className="mt-2 text-xs text-danger">{msg}</p> : null);

// ---------- Generic row editor (blocks / approvals / workforce / contacts) ----------
type Col = { key: string; placeholder: string; type?: "text" | "number" | "date" | "tel"; from?: MasterKey; options?: string[]; className?: string };

function Rows({ rows, cols, onChange, addLabel }: { rows: Row[]; cols: Col[]; onChange: (r: Row[]) => void; addLabel: string }) {
  const update = (id: string, key: string, val: string) => onChange(rows.map((r) => (r.id === id ? { ...r, [key]: val } : r)));
  return (
    <>
      {rows.length > 0 && (
        <div className="mb-3 space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              {cols.map((c) =>
                c.from || c.options ? (
                  <select key={c.key} value={r[c.key] ?? ""} onChange={(e) => update(r.id, c.key, e.target.value)} className={cn(inputClass, c.className)}>
                    <option value="">{c.placeholder}</option>
                    {c.from ? <MasterOptions from={c.from} /> : c.options!.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input
                    key={c.key}
                    type={c.type ?? "text"}
                    min={c.type === "number" ? 0 : undefined}
                    value={r[c.key] ?? ""}
                    onChange={(e) => update(r.id, c.key, e.target.value)}
                    placeholder={c.placeholder}
                    aria-label={c.placeholder}
                    className={cn(inputClass, c.className)}
                  />
                ),
              )}
              <button type="button" aria-label="Remove row" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="text-muted hover:text-danger">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => onChange([...rows, { id: Math.random().toString(36).slice(2, 9) }])}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-surface-muted"
      >
        <Plus size={16} /> {addLabel}
      </button>
    </>
  );
}

// ---------- Site details extra ----------
export function SiteInfoFields({ plan, onChange }: { plan: SitePlan; onChange: Patch }) {
  const txt = (key: keyof SitePlan, label: string, placeholder: string, className?: string) => (
    <Label text={label} className={className}>
      <input value={plan[key] as string} onChange={(e) => onChange({ [key]: e.target.value })} placeholder={placeholder} className={inputClass} />
    </Label>
  );
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      {txt("address", "Full address", "Survey no., road, landmark, pincode", "sm:col-span-2")}
      {txt("mapLink", "Google Maps link", "https://maps.google.com/…")}
      <Label text="Plot area">
        <div className="flex gap-2">
          <input type="number" min={0} value={plan.plotArea} onChange={(e) => onChange({ plotArea: e.target.value })} placeholder="e.g. 45000" className={inputClass} />
          <select value={plan.plotUnit} onChange={(e) => onChange({ plotUnit: e.target.value })} className={cn(inputClass, "w-28")}>
            <option>sq ft</option>
            <option>acres</option>
          </select>
        </div>
      </Label>
      <Label text="Project type">
        <select value={plan.projectType} onChange={(e) => onChange({ projectType: e.target.value })} className={inputClass}>
          <option value="">Select type…</option>
          <MasterOptions from="project-types" />
        </select>
      </Label>
      {txt("client", "Client / landowner", "e.g. Patil Developers")}
      {txt("rera", "RERA number", "e.g. P52100012345")}
    </div>
  );
}

// ---------- Planning structure ----------
export function BlockPlan({ plan, onChange }: { plan: SitePlan; onChange: Patch }) {
  const units = plan.blocks.reduce((s, b) => s + (Number(b.floors) || 0) * (Number(b.units) || 0), 0);
  return (
    <>
      <Rows
        rows={plan.blocks}
        onChange={(blocks) => onChange({ blocks })}
        addLabel="Add block / tower"
        cols={[
          { key: "name", placeholder: "Name (e.g. Tower A)" },
          { key: "type", placeholder: "Work type…", from: "block-types", className: "sm:w-44" },
          { key: "floors", placeholder: "Floors", type: "number", className: "sm:w-24" },
          { key: "units", placeholder: "Units / floor", type: "number", className: "sm:w-32" },
        ]}
      />
      {units > 0 && <p className="mt-2 text-xs text-muted">Total units planned: {units}. Stages come from Stage Templates.</p>}
    </>
  );
}

// ---------- Stage milestones ----------
export function Milestones({ plan, onChange }: { plan: SitePlan; onChange: Patch }) {
  return (
    <div className="grid gap-3 sm:grid-cols-5">
      {STAGES.map((s) => (
        <Label key={s.name} text={s.name}>
          <input
            type="date"
            value={plan.milestones[s.name] ?? ""}
            onChange={(e) => onChange({ milestones: { ...plan.milestones, [s.name]: e.target.value } })}
            className={inputClass}
          />
        </Label>
      ))}
    </div>
  );
}

// ---------- Budget split ----------
export function BudgetSplit({ plan, onChange, total }: { plan: SitePlan; onChange: Patch; total: string }) {
  const used = budgetHeads.reduce((s, h) => s + (Number(plan.budget[h]) || 0), 0);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-4">
        {budgetHeads.map((h) => (
          <Label key={h} text={`${h} (₹ Cr)`}>
            <input
              type="number" min={0} step={0.1}
              value={plan.budget[h] ?? ""}
              onChange={(e) => onChange({ budget: { ...plan.budget, [h]: e.target.value } })}
              className={inputClass}
            />
          </Label>
        ))}
      </div>
      {Number(total) > 0 && (
        <p className="mt-2 text-xs text-muted">Allocated ₹{used.toFixed(1)} of ₹{total} Cr · unallocated ₹{(Number(total) - used).toFixed(1)} Cr</p>
      )}
    </>
  );
}

// ---------- Approvals ----------
export function ApprovalList({ plan, onChange }: { plan: SitePlan; onChange: Patch }) {
  return (
    <Rows
      rows={plan.approvals}
      onChange={(approvals) => onChange({ approvals })}
      addLabel="Add approval"
      cols={[
        { key: "type", placeholder: "Approval…", from: "approval-types" },
        { key: "status", placeholder: "Status…", options: approvalStatus, className: "sm:w-40" },
        { key: "expiry", placeholder: "Expiry date", type: "date", className: "sm:w-44" },
      ]}
    />
  );
}

// ---------- Workforce plan ----------
export function WorkforcePlan({ plan, onChange }: { plan: SitePlan; onChange: Patch }) {
  const total = plan.workforce.reduce((s, w) => s + (Number(w.count) || 0), 0);
  return (
    <>
      <Rows
        rows={plan.workforce}
        onChange={(workforce) => onChange({ workforce })}
        addLabel="Add skill"
        cols={[
          { key: "skill", placeholder: "Skill…", from: "skills" },
          { key: "count", placeholder: "Workers", type: "number", className: "sm:w-32" },
        ]}
      />
      {total > 0 && <p className="mt-2 text-xs text-muted">Expected workers on site: {total}</p>}
    </>
  );
}

// ---------- Gate & safety setup ----------
export function GateSetup({ plan, onChange }: { plan: SitePlan; onChange: Patch }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Label text="Number of gates">
          <input type="number" min={1} value={plan.gates} onChange={(e) => onChange({ gates: e.target.value })} className={inputClass} />
        </Label>
        <Label text="Site opens at">
          <input type="time" value={plan.timeFrom} onChange={(e) => onChange({ timeFrom: e.target.value })} className={inputClass} />
        </Label>
        <Label text="Site closes at">
          <input type="time" value={plan.timeTo} onChange={(e) => onChange({ timeTo: e.target.value })} className={inputClass} />
        </Label>
      </div>
      <p className="mb-2 mt-5 text-sm font-medium">Emergency contacts</p>
      <Rows
        rows={plan.contacts}
        onChange={(contacts) => onChange({ contacts })}
        addLabel="Add contact"
        cols={[
          { key: "name", placeholder: "Name (e.g. City Hospital)" },
          { key: "phone", placeholder: "Phone", type: "tel", className: "sm:w-48" },
        ]}
      />
    </>
  );
}
