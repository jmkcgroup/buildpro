import { contractors } from "@/data/contractors";
import { projects } from "@/data/projects";
import { getProjectTeam } from "@/data/project-details";

// Masters = lists edited from the sidebar. Dropdowns on other pages show only these options.
// Saved in the browser (localStorage); once edited, the saved list is used instead of the dummy default.
export type MasterKey = "team" | "contractors" | "roles" | "trades" | "block-types" | "skills" | "issue-categories" | "stock-inventory" | "project-types" | "approval-types" | "materials";
export type MasterItem = { id: string; name: string; note?: string } & Record<string, string>;
export type MasterField = { name: string; label: string; from?: MasterKey; optional?: boolean };

const simple = (list: string[]) => list.map((name) => ({ id: name, name }));

// Each Block / Work Type has its own stages (in order). Edited from the Stage Templates page,
// and saved in the "stages" field of the block-types item (newline separated).
export const DEFAULT_STAGES: Record<string, string[]> = {
  Block: ["RCC", "Floor Finishing", "Electricals", "Interior & Services", "Handover"],
  "Water Tank": ["Excavation", "RCC", "Waterproofing", "Leak Testing", "Handover"],
  Parking: ["Excavation", "PCC & Base", "Flooring", "Electricals & Lighting", "Marking & Signage", "Handover"],
  Clubhouse: ["RCC", "Floor Finishing", "Electricals", "Interior & Services", "Handover"],
  STP: ["Excavation", "RCC", "Mechanical Install", "Electricals", "Testing", "Handover"],
  Road: ["Excavation", "Sub-base", "Asphalt / Paving", "Road Marking", "Handover"],
  "Boundary Wall": ["Foundation", "Masonry", "Plaster & Paint", "Handover"],
};

// Type's stages: the saved ones if any, otherwise the default (empty for a new type)
export function stagesOf(type?: MasterItem): string[] {
  if (!type) return DEFAULT_STAGES.Block;
  if (type.stages !== undefined) return type.stages ? type.stages.split("\n") : [];
  return DEFAULT_STAGES[type.name] ?? [];
}

export const masters: Record<MasterKey, { label: string; singular: string; hint: string; replace?: boolean; fields: MasterField[]; defaults: MasterItem[] }> = {
  team: {
    label: "In-house Team", singular: "team member", hint: "Company staff. Only these people appear in a site's 'Add team member'.", replace: true,
    fields: [{ name: "name", label: "Full name" }, { name: "role", label: "Role", from: "roles" }, { name: "phone", label: "Phone", optional: true }],
    defaults: [...new Map(projects.flatMap(getProjectTeam).map((m) => [m.name, m])).values()].slice(0, 2).map((m) => ({ id: m.name, name: m.name, role: m.role, phone: "" })),
  },
  contractors: {
    label: "Contractors", singular: "contractor", hint: "Only these contractors appear in a site's 'Add contractor' and worker form.", replace: true,
    fields: [{ name: "name", label: "Company name" }, { name: "trade", label: "Trade", from: "trades" }, { name: "phone", label: "Phone", optional: true }],
    defaults: contractors.map((c) => ({ id: c.id, name: c.name, trade: c.trade, phone: c.phone, rating: String(c.rating) })),
  },
  roles: {
    label: "Team Roles", singular: "role", hint: "Role dropdown for in-house team members.", fields: [{ name: "name", label: "Role" }],
    defaults: simple(["Project Manager", "Assistant Project Manager", "Project Engineer", "Senior Engineer", "Junior Engineer", "Project Supervisor", "Gate Keeper", "Store Keeper", "Surveyor", "Safety Officer", "Quality Engineer"]),
  },
  trades: {
    label: "Contractor Trades", singular: "trade", hint: "Trade dropdown for contractors.", fields: [{ name: "name", label: "Trade" }],
    defaults: simple([...new Set(contractors.map((c) => c.trade))]),
  },
  "block-types": {
    label: "Block / Work Types", singular: "type", hint: "Type dropdown for a site's 'Add block / work'. Set each type's stages in 'Stage Templates'.", fields: [{ name: "name", label: "Type" }],
    defaults: Object.entries(DEFAULT_STAGES).map(([name, stages]) => ({ id: name, name, stages: stages.join("\n") })),
  },
  skills: {
    label: "Worker Skills", singular: "skill", hint: "Skill dropdown for a site's 'Add worker'.", fields: [{ name: "name", label: "Skill" }],
    defaults: simple(["Skilled", "Semi-skilled", "Helper"]),
  },
  "issue-categories": {
    label: "Issue Categories", singular: "category", hint: "Category dropdown for a site's 'Add issue'.", fields: [{ name: "name", label: "Category" }],
    defaults: simple(["Quality Defect", "Safety Hazard", "Workmanship", "Material", "Design / Drawing", "Documentation", "Delay"]),
  },
  "stock-inventory": {
    label: "Stock Inventory", singular: "material", hint: "Material stock with quantity. Material dropdown for a new site's stock plan comes from here.",
    fields: [
      { name: "name", label: "Material" }, { name: "unit", label: "Unit" },
      { name: "qty", label: "Quantity in stock" }, { name: "minQty", label: "Minimum stock level", optional: true },
    ],
    defaults: [
      { id: "Cement", name: "Cement", unit: "bags", qty: "1000", minQty: "200" },
      { id: "Bricks", name: "Bricks", unit: "nos", qty: "50000", minQty: "10000" },
      { id: "Steel", name: "Steel (TMT)", unit: "tonnes", qty: "25", minQty: "5" },
      { id: "Sand", name: "Sand", unit: "brass", qty: "100", minQty: "20" },
    ],
  },
  materials: {
    label: "Materials", singular: "material", hint: "Material names and units.",
    fields: [{ name: "name", label: "Material" }, { name: "unit", label: "Unit (bags, nos, tonnes…)" }],
    defaults: [],
  },
  "project-types": {
    label: "Project Types", singular: "project type", hint: "Project type dropdown for a new site.", fields: [{ name: "name", label: "Type" }],
    defaults: simple(["Residential", "Commercial", "Mixed use"]),
  },
  "approval-types": {
    label: "Approval Types", singular: "approval", hint: "Permits / NOCs tracked on a new site.", fields: [{ name: "name", label: "Approval" }],
    defaults: simple(["Building Permission", "Environment NOC", "Fire NOC"]),
  },
};
