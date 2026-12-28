// Server only: module builder (Super Admin) and the generic records of the role view.
import { cache } from "react";
import { cookies } from "next/headers";
import { STRAPI_URL, TOKEN_COOKIE } from "@/lib/strapi";
import type { BuilderState, Config } from "@/lib/builder-types";

export async function backend(path: string, init: { method?: string; body?: BodyInit; json?: object; token?: string } = {}) {
  const token = init.token ?? (await cookies()).get(TOKEN_COOKIE)?.value;
  return fetch(`${STRAPI_URL}/api${path}`, {
    method: init.method ?? "GET",
    cache: "no-store",
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(init.json && { "Content-Type": "application/json" }) },
    body: init.json ? JSON.stringify(init.json) : init.body,
  });
}

// null = not found / not allowed
export async function read<T>(path: string): Promise<T | null> {
  const res = await backend(path);
  if ([401, 403, 404].includes(res.status)) return null;
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error?.message ?? `Backend error ${res.status}`);
  return res.json();
}

export const getConfig = cache(() => read<Config>("/dashboard/config"));

export async function getBuilder() {
  const state = await read<BuilderState>("/builder");
  if (!state) throw new Error("Only the Super Admin can open this page.");
  return state;
}
