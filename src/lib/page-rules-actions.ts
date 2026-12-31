"use server";

// Built-in pages the Super Admin closed for a role. A rule can only take access away.
import { send } from "@/lib/strapi";

export type PageRule = { area: string; view: boolean; add: boolean; edit: boolean };

/* eslint-disable @typescript-eslint/no-explicit-any */
const list = async (role: string): Promise<any[]> =>
  (await send("GET", `/page-rules?filters[role][$eq]=${encodeURIComponent(role)}&pagination[pageSize]=100`)).data;

export async function pageRules(role: string): Promise<PageRule[] | null> {
  try {
    return (await list(role)).map((r) => ({ area: r.area, view: r.view !== false, add: r.add !== false, edit: r.edit !== false }));
  } catch {
    return null;
  }
}

export async function savePageRules(role: string, rules: PageRule[]): Promise<{ error?: string }> {
  try {
    const saved = await list(role);
    for (const rule of rules) {
      const row = saved.find((r) => r.area === rule.area);
      const data = { code: `${role}:${rule.area}`, role, ...rule };
      if (row) await send("PUT", `/page-rules/${row.documentId}`, { data });
      else if (!rule.view || !rule.add || !rule.edit) await send("POST", "/page-rules", { data });
    }
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save." };
  }
}

// Permissions that can be given as well as taken away: the choice is always stored
export async function saveFlowRules(role: string, rules: PageRule[]): Promise<{ error?: string }> {
  try {
    const saved = await list(role);
    for (const rule of rules) {
      const row = saved.find((r) => r.area === rule.area);
      const data = { code: `${role}:${rule.area}`, role, ...rule };
      if (row) await send("PUT", `/page-rules/${row.documentId}`, { data });
      else await send("POST", "/page-rules", { data });
    }
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save." };
  }
}
