export const FIELD_TYPES: Record<string, string> = {
  "short-text": "Short text", "long-text": "Long text", number: "Number", currency: "Currency", "yes-no": "Yes / No", date: "Date",
  dropdown: "Dropdown", "multi-select": "Multi-select", phone: "Phone", email: "Email", file: "Photo / file", site: "Site", relation: "Relation to module",
};
export const ACTIONS = ["view", "create", "edit", "delete", "export"] as const;
export const SCOPES: Record<string, string> = { all: "All records", "own-sites": "Own sites", "own-records": "Only records they created" };

export type Field = { id: string; key: string; label: string; type: string; required: boolean; showInList: boolean; active: boolean; options: string[]; target: string };
export type Module = { id: string; key: string; name: string; active: boolean; records: number; fields: Field[] };
export type Role = { id: number; type: string; name: string; custom: boolean; active: boolean };
export type Rule = { role: number; module: string; actions: string[]; scope: string; fieldAccess: Record<string, string> };
export type User = { id: number; email: string; fullName: string; role: number; blocked: boolean; projects: string[]; self: boolean; contractor: string };
export type Site = { id: string; name: string };
export type BuilderState = { modules: Module[]; roles: Role[]; rules: Rule[]; users: User[]; sites: Site[]; contractors: { id: string; name: string }[] };

export type ViewField = { key: string; label: string; type: string; required: boolean; options: string[]; showInList: boolean; access: "view" | "edit" };
export type ViewModule = { key: string; name: string; actions: string[]; scope: string; fields: ViewField[] };
export type Config = { user: { username: string; fullName: string; role: string; superadmin: boolean; custom: boolean }; modules: ViewModule[]; sites: Site[] };
export type Item = { id: string; data: Record<string, unknown>; labels: Record<string, string>; updatedAt: string };
