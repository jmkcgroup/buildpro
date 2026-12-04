import { contractors } from "@/data/contractors";
import { projects } from "@/data/projects";
import { getProjectTeam } from "@/data/project-details";

// Masters = sidebar se edit hone wali lists. Baaki pages ke dropdowns sirf yahi options dikhate hain.
// Browser (localStorage) me save; ek baar edit kiya to dummy default ki jagah saved list chalegi.
export type MasterKey = "team" | "contractors" | "roles" | "trades" | "block-types" | "skills" | "issue-categories";
export type MasterItem = { id: string; name: string; note?: string } & Record<string, string>;
export type MasterField = { name: string; label: string; from?: MasterKey; optional?: boolean };

const simple = (list: string[]) => list.map((name) => ({ id: name, name }));

// Har Block / Work Type ki apni stages (order me). Stage Templates page se edit hoti hain,
// aur block-types item ke "stages" field me (newline se judi) save hoti hain.
export const DEFAULT_STAGES: Record<string, string[]> = {
  Block: ["RCC", "Floor Finishing", "Electricals", "Interior & Services", "Handover"],
  "Water Tank": ["Excavation", "RCC", "Waterproofing", "Leak Testing", "Handover"],
  Parking: ["Excavation", "PCC & Base", "Flooring", "Electricals & Lighting", "Marking & Signage", "Handover"],
  Clubhouse: ["RCC", "Floor Finishing", "Electricals", "Interior & Services", "Handover"],
  STP: ["Excavation", "RCC", "Mechanical Install", "Electricals", "Testing", "Handover"],
  Road: ["Excavation", "Sub-base", "Asphalt / Paving", "Road Marking", "Handover"],
  "Boundary Wall": ["Foundation", "Masonry", "Plaster & Paint", "Handover"],
};

// Type ki stages: saved ho to wahi, warna default (naye type ke liye khali)
export function stagesOf(type?: MasterItem): string[] {
  if (!type) return DEFAULT_STAGES.Block;
  if (type.stages !== undefined) return type.stages ? type.stages.split("\n") : [];
  return DEFAULT_STAGES[type.name] ?? [];
}

export const masters: Record<MasterKey, { label: string; singular: string; hint: string; replace?: boolean; fields: MasterField[]; defaults: MasterItem[] }> = {
  team: {
    label: "In-house Team", singular: "team member", hint: "Company staff. Site ke 'Add team member' me sirf yahi log dikhenge.", replace: true,
    fields: [{ name: "name", label: "Full name" }, { name: "role", label: "Role", from: "roles" }, { name: "phone", label: "Phone", optional: true }],
    defaults: [...new Map(projects.flatMap(getProjectTeam).map((m) => [m.name, m])).values()].map((m) => ({ id: m.name, name: m.name, role: m.role, phone: "" })),
  },
  contractors: {
    label: "Contractors", singular: "contractor", hint: "Site pe 'Add contractor' aur worker form me sirf yahi contractors dikhenge.", replace: true,
    fields: [{ name: "name", label: "Company name" }, { name: "trade", label: "Trade", from: "trades" }, { name: "phone", label: "Phone", optional: true }],
    defaults: contractors.map((c) => ({ id: c.id, name: c.name, trade: c.trade, phone: c.phone, rating: String(c.rating) })),
  },
  roles: {
    label: "Team Roles", singular: "role", hint: "In-house team member ke role ka dropdown.", fields: [{ name: "name", label: "Role" }],
    defaults: simple(["Site Manager", "Senior Engineer", "Site Engineer", "Site Supervisor", "Safety Officer", "Store Keeper", "Surveyor"]),
  },
  trades: {
    label: "Contractor Trades", singular: "trade", hint: "Contractor ke kaam (trade) ka dropdown.", fields: [{ name: "name", label: "Trade" }],
    defaults: simple([...new Set(contractors.map((c) => c.trade))]),
  },
  "block-types": {
    label: "Block / Work Types", singular: "type", hint: "Site pe 'Add block / work' ka Type dropdown. Har type ki stages 'Stage Templates' me set karo.", fields: [{ name: "name", label: "Type" }],
    defaults: Object.entries(DEFAULT_STAGES).map(([name, stages]) => ({ id: name, name, stages: stages.join("\n") })),
  },
  skills: {
    label: "Worker Skills", singular: "skill", hint: "Site pe 'Add worker' ka Skill dropdown.", fields: [{ name: "name", label: "Skill" }],
    defaults: simple(["Skilled", "Semi-skilled", "Helper"]),
  },
  "issue-categories": {
    label: "Issue Categories", singular: "category", hint: "Site pe 'Add issue' ka Category dropdown.", fields: [{ name: "name", label: "Category" }],
    defaults: simple(["Quality Defect", "Safety Hazard", "Workmanship", "Material", "Design / Drawing", "Documentation", "Delay"]),
  },
};
