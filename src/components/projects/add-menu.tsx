"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, Boxes, ClipboardCheck, Handshake, HardHat, Plus, UserPlus, X, type LucideIcon } from "lucide-react";
import type { Checklist, Issue, Project, Worker } from "@/types";
import { getAssignmentsByProject } from "@/data/contractors";
import { stagesOf, useContractorLookup, useMaster, type MasterItem } from "@/lib/masters";
import { priorityMeta } from "@/lib/health";
import { DATA_AS_OF } from "@/lib/stages";
import { saveSiteItem, useSiteItems, type SiteKind } from "@/lib/site-store";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Field = { name: string; label: string; options?: { value: string; label: string }[]; placeholder?: string; long?: boolean; optional?: boolean };
type Values = Record<string, string>;

const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const shortId = () => Date.now().toString().slice(-5);

// Dropdown options sirf Masters (sidebar) se aate hain
type Lists = { team: MasterItem[]; contractors: MasterItem[]; blockTypes: MasterItem[]; skills: MasterItem[]; issueCategories: MasterItem[] };
const noLists: Lists = { team: [], contractors: [], blockTypes: [], skills: [], issueCategories: [] };

// Site pe kya kya add ho sakta hai: har option ka form + save hone wala object
function addOptions(p: Project, siteContractors: { value: string; label: string }[], lists: Lists) {
  const options: { kind: SiteKind; label: string; hint: string; icon: LucideIcon; fields: Field[]; build: (v: Values) => { id: string } }[] = [
    {
      kind: "blocks", label: "Block / Work", hint: "Tower, tank, parking…", icon: Boxes,
      fields: [
        { name: "type", label: "Type", options: opts(lists.blockTypes.map((b) => b.name)) },
        { name: "name", label: "Name", placeholder: "e.g. Block C, Overhead Tank" },
      ],
      // Type ki stages (Stage Templates) block pe copy; pehli stage se shuru
      build: (v) => {
        const stages = stagesOf(lists.blockTypes.find((b) => b.name === v.type));
        return { id: `${Date.now()}`, name: v.name, type: v.type, stages, stage: stages[0] ?? "Not started", progress: 0, workers: 0, issues: 0 };
      },
    },
    {
      kind: "team", label: "Team member", hint: "From In-house Team master", icon: UserPlus,
      fields: [{ name: "member", label: "Team member", options: lists.team.map((m) => ({ value: m.id, label: `${m.name} · ${m.role}` })) }],
      build: (v) => {
        const m = lists.team.find((t) => t.id === v.member)!;
        return { id: `${Date.now()}`, name: m.name, role: m.role };
      },
    },
    {
      kind: "contractors", label: "Contractor", hint: "From Contractors master", icon: Handshake,
      fields: [
        {
          name: "contractorId", label: "Contractor",
          options: lists.contractors.filter((c) => !siteContractors.some((s) => s.value === c.id)).map((c) => ({ value: c.id, label: `${c.name} · ${c.trade}` })),
        },
      ],
      build: (v) => ({ id: v.contractorId, contractorId: v.contractorId, behindSchedule: false }),
    },
    {
      kind: "issues", label: "Issue", hint: "Problem / defect on site", icon: AlertTriangle,
      fields: [
        { name: "title", label: "Title", placeholder: "e.g. Water leakage in lift pit" },
        { name: "category", label: "Category", options: opts(lists.issueCategories.map((c) => c.name)) },
        { name: "priority", label: "Priority", options: Object.entries(priorityMeta).map(([k, m]) => ({ value: k, label: m.label })) },
        { name: "location", label: "Location", placeholder: "e.g. Block A, 5th floor", optional: true },
        { name: "assignedTo", label: "Assign to", options: siteContractors.map((c) => ({ value: c.label, label: c.label })) },
      ],
      build: (v): Issue => ({
        id: `IR-${shortId()}`, projectId: p.id, projectName: p.name, title: v.title, category: v.category, stage: p.stage, location: v.location || "Site",
        priority: v.priority as Issue["priority"], status: "open", assignedTo: v.assignedTo, raisedBy: "Super Admin", raisedOn: DATA_AS_OF,
      }),
    },
    {
      kind: "checklist", label: "Checklist", hint: "Safety / quality inspection", icon: ClipboardCheck,
      fields: [
        { name: "type", label: "Type", options: [{ value: "safety", label: "Safety" }, { value: "quality", label: "Quality" }] },
        { name: "title", label: "Title", placeholder: "e.g. Scaffolding inspection" },
        { name: "location", label: "Location", placeholder: "e.g. Block B", optional: true },
        { name: "items", label: "Points (one per line)", long: true, optional: true, placeholder: "Helmets worn\nNet installed" },
      ],
      build: (v): Checklist => ({
        id: `CL-${shortId()}`, projectId: p.id, projectName: p.name, title: v.title, type: v.type as Checklist["type"], stage: p.stage,
        location: v.location || "Site", status: "pending", submittedBy: p.manager, submittedOn: DATA_AS_OF,
        items: (v.items || "General check").split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ text, result: "pending" as const })),
      }),
    },
    {
      kind: "workforce", label: "Worker", hint: "Labour under a contractor", icon: HardHat,
      fields: [
        { name: "name", label: "Worker name", placeholder: "e.g. Ramesh Pawar" },
        { name: "contractorId", label: "Contractor", options: siteContractors },
        { name: "skill", label: "Skill", options: opts(lists.skills.map((s) => s.name)) },
      ],
      build: (v): Worker => ({
        id: `W-${shortId()}`, name: v.name, projectId: p.id, contractorId: v.contractorId, skill: v.skill as Worker["skill"],
        status: "present", inTime: "09:00", wage: ({ Skilled: 900, "Semi-skilled": 700, Helper: 550 } as Record<string, number>)[v.skill] ?? 550, kyc: "pending",
      }),
    },
  ];
  return options;
}

// Site ke contractors (dummy + naye assign kiye)
function useSiteContractors(projectId: string) {
  const lookup = useContractorLookup();
  const list = useSiteItems("contractors", projectId, getAssignmentsByProject(projectId).map((a) => ({ id: a.contractorId })));
  return list.map((a) => ({ value: a.id, label: lookup(a.id).name }));
}

// Popup form: header menu aur tabs ke Add button dono yahi use karte hain
function AddDialog({ project, kind, onClose }: { project: Project; kind: SiteKind; onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const lists: Lists = { team: useMaster("team")[0], contractors: useMaster("contractors")[0], blockTypes: useMaster("block-types")[0], skills: useMaster("skills")[0], issueCategories: useMaster("issue-categories")[0] };
  const option = addOptions(project, useSiteContractors(project.id), lists).find((o) => o.kind === kind)!;
  const [values, setValues] = useState<Values>({});
  const value = (f: Field) => values[f.name] ?? f.options?.[0]?.value ?? "";
  const empty = option.fields.some((f) => !f.optional && !value(f).trim());

  function save() {
    if (empty) return;
    const all = Object.fromEntries(option.fields.map((f) => [f.name, value(f).trim()]));
    saveSiteItem(kind, project.id, option.build(all));
    onClose();
    const tab = `/sites/${project.id}/${kind}`;
    if (pathname !== tab) router.push(tab);
  }

  // body me render, taaki koi bhi card / icon popup ke upar na aaye
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px] print:hidden" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold">
            <option.icon size={18} className="text-primary" /> Add {option.label}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-foreground" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="space-y-3">
          {option.fields.map((f, i) => {
            const cls = "w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
            const set = (v: string) => setValues({ ...values, [f.name]: v });
            return (
              <label key={f.name} className="block">
                <span className="mb-1 block text-xs font-medium text-muted">{f.label}</span>
                {f.options ? (
                  f.options.length ? (
                    <select value={value(f)} onChange={(e) => set(e.target.value)} className={cn(cls, "h-9")}>
                      {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <p className="text-sm text-muted">Nothing left to choose.</p>
                  )
                ) : f.long ? (
                  <textarea rows={3} value={value(f)} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} className={cn(cls, "py-2")} />
                ) : (
                  <input autoFocus={i === 0} value={value(f)} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} className={cn(cls, "h-9")} />
                )}
              </label>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className={buttonStyles("outline")}>Cancel</button>
          <button onClick={save} disabled={empty} className={cn(buttonStyles("primary"), "disabled:opacity-50")}>Save</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Tab ke andar wala chhota "+ Add" button
export function AddButton({ project, kind }: { project: Project; kind: SiteKind }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={buttonStyles("primary")}>
        <Plus size={16} /> Add
      </button>
      {open && <AddDialog project={project} kind={kind} onClose={() => setOpen(false)} />}
    </>
  );
}

// Header ka "+ Add" menu
export function AddMenu({ project }: { project: Project }) {
  const [menu, setMenu] = useState(false);
  const [kind, setKind] = useState<SiteKind | null>(null);
  const options = addOptions(project, [], noLists);

  return (
    <div className="relative print:hidden" onMouseLeave={() => setMenu(false)}>
      <button onClick={() => setMenu(!menu)} className={cn(buttonStyles("primary"), "h-8 text-xs")}>
        <Plus size={14} /> Add
      </button>
      {menu && (
        <div className="absolute right-0 z-20 w-60 pt-1">
          <div className="rounded-xl border border-border bg-surface p-1 shadow-lg">
            {options.map((o) => (
              <button
                key={o.kind}
                onClick={() => {
                  setKind(o.kind);
                  setMenu(false);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-surface-muted"
              >
                <o.icon size={16} className="shrink-0 text-muted" />
                <span>
                  <span className="block text-sm font-medium">{o.label}</span>
                  <span className="block text-[11px] text-muted">{o.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {kind && <AddDialog project={project} kind={kind} onClose={() => setKind(null)} />}
    </div>
  );
}
