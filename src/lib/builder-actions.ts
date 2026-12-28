"use server";

import { revalidatePath } from "next/cache";
import { backend } from "@/lib/builder";

export type Saved = { error?: string; id?: string | number };

async function send(path: string, method: string, json?: object): Promise<Saved> {
  try {
    const res = await backend(path, { method, json });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) return { error: "Please sign in again." };
    if (!res.ok) return { error: body.error?.message ?? `Backend error ${res.status}` };
    revalidatePath("/", "layout");
    return { id: body.data?.id ?? body.id };
  } catch {
    return { error: "Could not reach the server." };
  }
}

export async function builderSave(what: "module" | "field" | "reorder" | "role" | "rules" | "user", body: object) {
  return send(`/builder/${what}`, "POST", body);
}

export async function recordSave(module: string, id: string | null, data: object) {
  return send(`/dashboard/m/${encodeURIComponent(module)}${id ? `/${encodeURIComponent(id)}` : ""}`, id ? "PUT" : "POST", { data });
}

export async function recordDelete(module: string, id: string) {
  return send(`/dashboard/m/${encodeURIComponent(module)}/${encodeURIComponent(id)}`, "DELETE");
}
