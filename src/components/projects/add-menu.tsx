"use client";

import { useRef, useState } from "react";
import { useDialog } from "@/lib/use-dismiss";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, Boxes, ClipboardCheck, Handshake, HardHat, Pencil, Plus, Trash2, UserPlus, X, type LucideIcon } from "lucide-react";
import type { Checklist, Issue, Project, Worker } from "@/types";
import { getAssignmentsByProject } from "@/data/contractors";
import { stagesOf, useContractorLookup, useMaster, type MasterItem } from "@/lib/masters";
import { floorOf, useSiteBlocks, useSiteZones, type Zone } from "./block-zones";
import { priorityMeta } from "@/lib/health";
import { DATA_AS_OF, stageTint } from "@/lib/stages";
import { removeSiteItem, saveSiteItem, updateSiteItem, useEditMode, useSiteItems, type SiteKind } from "@/lib/site-store";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CameraProof, type PhotoProof } from "@/components/camera-proof";

// auto = default derived from other fields (e.g. a floor zone's contractor); note = small hint below the field
type Field = { name: string; label: string; options?: { value: string; label: string }[]; placeholder?: string; long?: boolean; optional?: boolean; auto?: string; note?: string };
type Values = Record<string, string>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Item = { id: string } & Record<string, any>;

const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const shortId = () => Date.now().toString().slice(-5);
// Invalid / empty value = 0 floors (no floor zones will be created)
const toFloors = (v: string) => Math.max(0, Math.floor(Number(v)) || 0);

// Dropdown options come only from Masters (sidebar)
// blocks / zones / contractorName = the site's own data (to assign an issue by floor zone)
type Lists = {
  team: MasterItem[]; contractors: MasterItem[]; blockTypes: MasterItem[]; skills: MasterItem[]; issueCategories: MasterItem[];
  blocks: { id: string; name: string; floors?: number }[]; zones: Zone[]; contractorName: (id: string) => string;
};
const noLists: Lists = { team: [], contractors: [], blockTypes: [], skills: [], issueCategories: [], blocks: [], zones: [], contractorName: () => "" };
// 1 → "1st", 7 → "7th", 12 → "12th"
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

// What can be added on a site: each option's form + the object that gets saved
// patch = what to change in the old item on edit (if absent, form values are merged directly)
// picked(name) = value currently chosen in the form (for dependent dropdowns, e.g. block → floors)
function addOptions(p: Project, siteContractors: { value: string; label: string }[], lists: Lists, editingId?: string, picked: (name: string) => string | undefined = () => undefined) {
  // Issue: block + floor → the floor's zone → contractor + PM automatically
  const block = lists.blocks.find((b) => b.name === (picked("block") ?? lists.blocks[0]?.name));
  const zoneFor = (blockName: string, floor: string) => {
    const b = lists.blocks.find((x) => x.name === blockName);
    return b && floor ? lists.zones.find((z) => z.blockId === b.id && +floor >= z.from && +floor <= z.to) : undefined;
  };
  const zone = block && zoneFor(block.name, picked("floor") ?? "");
  const zoneContractor = zone && lists.contractorName(zone.contractorId);
  const assignOpts = siteContractors.map((c) => ({ value: c.label, label: c.label }));
  if (zoneContractor && !assignOpts.some((o) => o.value === zoneContractor)) assignOpts.unshift({ value: zoneContractor, label: zoneContractor });
  const issueValues = (v: Values) => {
    const z = zoneFor(v.block, v.floor);
    return {
      title: v.title, category: v.category, priority: v.priority as Issue["priority"], assignedTo: v.assignedTo, manager: z?.manager,
      location: v.block ? (v.floor ? `${v.block}, ${ordinal(+v.floor)} floor` : v.block) : "Site",
    };
  };

  const options: { kind: SiteKind; label: string; hint: string; icon: LucideIcon; fields: Field[]; build: (v: Values) => { id: string }; patch?: (v: Values, prev: Item) => object }[] = [
    {
      kind: "blocks", label: "Block / Work", hint: "Tower, tank, parking…", icon: Boxes,
      fields: [
        { name: "type", label: "Type", options: opts(lists.blockTypes.map((b) => b.name)) },
        { name: "name", label: "Name", placeholder: "e.g. Block C, Overhead Tank" },
        { name: "floors", label: "Total floors (if it is a tower)", placeholder: "e.g. 100", optional: true },
      ],
      // Copy the type's stages (Stage Templates) to the block; start from the first stage
      build: (v) => {
        const stages = stagesOf(lists.blockTypes.find((b) => b.name === v.type));
        return { id: `${Date.now()}`, name: v.name, type: v.type, floors: toFloors(v.floors), stages, stage: stages[0] ?? "Not started", progress: 0, workers: 0, issues: 0 };
      },
      // If the type is the same keep the progress; if the type changed, use the new stages
      patch: (v, prev) => {
        if (prev.type === v.type) return { name: v.name, floors: toFloors(v.floors) };
        const stages = stagesOf(lists.blockTypes.find((b) => b.name === v.type));
        return { name: v.name, type: v.type, floors: toFloors(v.floors), stages, stage: stages[0] ?? "Not started", progress: 0 };
      },
    },
    {
      kind: "team", label: "Team member", hint: "From In-house Team master", icon: UserPlus,
      fields: [{ name: "member", label: "Team member", options: lists.team.map((m) => ({ value: m.id, label: `${m.name} · ${m.role}` })) }],
      build: (v) => {
        const m = lists.team.find((t) => t.id === v.member)!;
        return { id: `${Date.now()}`, name: m.name, role: m.role };
      },
      patch: (v) => {
        const m = lists.team.find((t) => t.id === v.member)!;
        return { name: m.name, role: m.role };
      },
    },
    {
      kind: "contractors", label: "Contractor", hint: "From Contractors master", icon: Handshake,
      fields: [
        {
          name: "contractorId", label: "Contractor",
          options: lists.contractors
            .filter((c) => c.id === editingId || !siteContractors.some((s) => s.value === c.id))
            .map((c) => ({ value: c.id, label: `${c.name} · ${c.trade}` })),
        },
      ],
      build: (v) => ({ id: v.contractorId, contractorId: v.contractorId, behindSchedule: false }),
      patch: (v) => ({ id: v.contractorId, contractorId: v.contractorId }),
    },
    {
      kind: "issues", label: "Issue", hint: "Problem / defect on site", icon: AlertTriangle,
      fields: [
        { name: "title", label: "Title", placeholder: "e.g. Water leakage in lift pit" },
        { name: "category", label: "Category", options: opts(lists.issueCategories.map((c) => c.name)) },
        { name: "priority", label: "Priority", options: Object.entries(priorityMeta).map(([k, m]) => ({ value: k, label: m.label })) },
        { name: "block", label: "Block", optional: true, options: [...lists.blocks.map((b) => ({ value: b.name, label: b.name })), { value: "", label: "General site area" }] },
        {
          name: "floor", label: "Floor", optional: true,
          options: [{ value: "", label: "Whole block" }, ...Array.from({ length: block?.floors ?? 0 }, (_, i) => ({ value: String(i + 1), label: `Floor ${i + 1}` }))],
        },
        {
          name: "assignedTo", label: "Assign to", options: assignOpts, auto: zoneContractor || undefined,
          note: zone ? `Auto from zone floors ${zone.from}–${zone.to} · PM: ${zone.manager}` : picked("floor") ? "No zone covers this floor — pick contractor" : undefined,
        },
      ],
      build: (v): Issue => ({
        id: `IR-${shortId()}`, projectId: p.id, projectName: p.name, stage: p.stage, status: "open", raisedBy: "Super Admin", raisedOn: DATA_AS_OF, ...issueValues(v),
      }),
      patch: (v) => issueValues(v),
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
      // Keep the result (ok / not-ok) of points that already existed
      patch: (v, prev) => ({
        type: v.type, title: v.title, location: v.location || "Site",
        items: (v.items || "General check").split("\n").map((t) => t.trim()).filter(Boolean)
          .map((text) => prev.items.find((i: { text: string }) => i.text === text) ?? { text, result: "pending" }),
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

// Contractors of the site (dummy + newly assigned)
export function useSiteContractors(projectId: string) {
  const lookup = useContractorLookup();
  const list = useSiteItems("contractors", projectId, getAssignmentsByProject(projectId).map((a) => ({ id: a.contractorId })));
  return list.map((a) => ({ value: a.id, label: lookup(a.id).name }));
}

// Popup form: used by both the header menu and the tabs' Add buttons
function AddDialog({ project, kind, item, onClose }: { project: Project; kind: SiteKind; item?: Item; onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const contractorName = useContractorLookup();
  const lists: Lists = {
    team: useMaster("team")[0], contractors: useMaster("contractors")[0], blockTypes: useMaster("block-types")[0], skills: useMaster("skills")[0], issueCategories: useMaster("issue-categories")[0],
    blocks: useSiteBlocks(project), zones: useSiteZones(project), contractorName: (id) => contractorName(id).name,
  };
  const [values, setValues] = useState<Values>({});
  const [photo, setPhoto] = useState<PhotoProof | null>(null);
  const needsPhoto = kind === "issues" && !item;
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(panelRef, onClose);
  // On Edit the form is filled with the old values
  const initial = (name: string): string | undefined => {
    if (!item) return undefined;
    if (name === "member") return lists.team.find((t) => t.name === item.name)?.id;
    if (name === "items") return item.items?.map((i: { text: string }) => i.text).join("\n");
    // Issue location "Block A, 7th floor" → block + floor
    if (kind === "issues" && name === "block") return lists.blocks.find((b) => item.location.split(",")[0] === b.name)?.name ?? "";
    if (kind === "issues" && name === "floor") return Number.isNaN(floorOf(item.location)) ? "" : String(floorOf(item.location));
    if (typeof item[name] === "number") return item[name] ? String(item[name]) : "";
    return typeof item[name] === "string" ? item[name] : undefined;
  };
  const option = addOptions(project, useSiteContractors(project.id), lists, item?.id, (n) => values[n] ?? initial(n)).find((o) => o.kind === kind)!;
  // the auto value (zone contractor) applies only on a new issue, or after the block/floor is changed in edit
  const touched = "block" in values || "floor" in values;
  const value = (f: Field) =>
    values[f.name] ?? (f.auto !== undefined && (touched || !item) ? f.auto : initial(f.name)) ?? f.options?.[0]?.value ?? "";
  const empty = option.fields.some((f) => !f.optional && !value(f).trim()) || (needsPhoto && !photo);

  function save() {
    if (empty) return;
    const all = Object.fromEntries(option.fields.map((f) => [f.name, value(f).trim()]));
    if (item) {
      const next = { ...item, ...(option.patch ? option.patch(all, item) : all) };
      if (next.id !== item.id) removeSiteItem(kind, project.id, item.id);
      updateSiteItem(kind, project.id, next);
      return onClose();
    }
    saveSiteItem(kind, project.id, needsPhoto ? { ...option.build(all), photo } : option.build(all));
    onClose();
    const tab = `/sites/${project.id}/${kind}`;
    if (pathname !== tab) router.push(tab);
  }

  // rendered in body, so no card / icon appears above the popup
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px] print:hidden">
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="add-dialog-title" tabIndex={-1} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl outline-none">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="add-dialog-title" className="flex items-center gap-2 font-semibold">
            <option.icon size={18} className="text-primary" /> {item ? "Edit" : "Add"} {option.label}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-foreground" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="space-y-3">
          {option.fields.map((f, i) => {
            const cls = "w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
            // If block/floor changes, the contractor is auto-picked from the zone again (floor resets when the block changes)
            const set = (v: string) => {
              const next: Values = { ...values, [f.name]: v, ...(f.name === "block" && { floor: "" }) };
              if (f.name === "block" || f.name === "floor") delete next.assignedTo;
              setValues(next);
            };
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
                {f.note && <span className="mt-1 block text-[11px] text-primary">{f.note}</span>}
              </label>
            );
          })}
          {needsPhoto && <CameraProof label="Issue photo" value={photo} onChange={setPhoto} />}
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

// Small "+ Add" button inside a tab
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

export function RaiseIssueButton({ projects }: { projects: Project[] }) {
  const [step, setStep] = useState<"closed" | "pick" | "form">("closed");
  const [id, setId] = useState(projects[0]?.id ?? "");
  const panelRef = useRef<HTMLDivElement>(null);
  const close = () => setStep("closed");
  const project = projects.find((p) => p.id === id);
  return (
    <>
      <button onClick={() => setStep("pick")} className={buttonStyles("primary")}>
        <AlertTriangle size={16} /> Raise issue
      </button>
      {step === "pick" && <PickSite panelRef={panelRef} projects={projects} id={id} setId={setId} onClose={close} onNext={() => setStep("form")} />}
      {step === "form" && project && <AddDialog project={project} kind="issues" onClose={close} />}
    </>
  );
}

function PickSite({ panelRef, projects, id, setId, onClose, onNext }: {
  panelRef: React.RefObject<HTMLDivElement | null>; projects: Project[]; id: string; setId: (v: string) => void; onClose: () => void; onNext: () => void;
}) {
  useDialog(panelRef, onClose);
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px] print:hidden">
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="pick-site-title" tabIndex={-1} className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl outline-none">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="pick-site-title" className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} className="text-primary" /> Raise issue</h2>
          <button onClick={onClose} className="text-muted hover:text-foreground" aria-label="Close"><X size={18} /></button>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Site</span>
          <select value={id} onChange={(e) => setId(e.target.value)} className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className={buttonStyles("outline")}>Cancel</button>
          <button onClick={onNext} disabled={!id} className={cn(buttonStyles("primary"), "disabled:opacity-50")}>Next</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}


// Header "+ Add" menu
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

// In edit mode, each item gets: pencil (edit popup) + trash (delete)
export function ItemActions({ project, kind, item }: { project: Project; kind: SiteKind; item: Item }) {
  const editMode = useEditMode();
  const [open, setOpen] = useState(false);
  if (!editMode) return null;
  const btn = "rounded-md p-1.5 text-muted hover:bg-surface-muted";
  return (
    <span className="flex shrink-0 gap-1 print:hidden" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setOpen(true)} className={cn(btn, "hover:text-primary")} aria-label="Edit"><Pencil size={14} /></button>
      <button
        onClick={() => confirm("Delete this item?") && removeSiteItem(kind, project.id, item.id)}
        className={cn(btn, "hover:text-danger")}
        aria-label="Delete"
      >
        <Trash2 size={14} />
      </button>
      {open && <AddDialog project={project} kind={kind} item={item} onClose={() => setOpen(false)} />}
    </span>
  );
}

// Issues / Checklist / Workforce: simple list in edit mode, with edit + delete on every row
export function EditList({ project, kind, items, label }: { project: Project; kind: SiteKind; items: Item[]; label: (i: Item) => string }) {
  return (
    <div className="divide-y divide-border rounded-2xl border border-primary/40 bg-surface">
      {items.map((i) => (
        <div key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5" style={kind === "issues" && "stage" in i ? stageTint(String(i.stage)) : undefined}>
          <span className="min-w-0 truncate text-sm">{label(i)}</span>
          <ItemActions project={project} kind={kind} item={i} />
        </div>
      ))}
      {items.length === 0 && <p className="p-4 text-sm text-muted">Nothing here yet.</p>}
    </div>
  );
}
