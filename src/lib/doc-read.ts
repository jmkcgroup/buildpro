// Server only: documents are read from the backend with the caller's login, so the backend decides what each role sees.
// Nothing is kept in this app's own folder: a deploy would lose it, and the container may not write there.
import { cookies } from "next/headers";
import { STRAPI_URL, TOKEN_COOKIE } from "@/lib/strapi";

export async function tokenOf(req: Request) {
  return req.headers.get("authorization")?.replace(/^Bearer /, "") || (await cookies()).get(TOKEN_COOKIE)?.value || "";
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function readRows(req: Request, path: string): Promise<any[]> {
  const headers = { Authorization: `Bearer ${await tokenOf(req)}` };
  const rows: any[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await fetch(`${STRAPI_URL}/api${path}&sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=100`, { headers, cache: "no-store" });
    if (res.status === 403) return []; // this role has none
    if (!res.ok) throw new Error(`Backend error ${res.status}`);
    const json = await res.json();
    rows.push(...json.data);
    pages = json.meta?.pagination?.pageCount ?? 1;
  }
  return rows;
}

// a saved file, shown in the page when the browser can, otherwise downloaded
export async function sendFile(req: Request, file?: { url: string; name: string; mime: string } | null) {
  if (!file) return new Response(null, { status: 404 });
  const res = await fetch(file.url.startsWith("http") ? file.url : `${STRAPI_URL}${file.url}`, { cache: "no-store" });
  if (!res.ok) return new Response(null, { status: 404 });
  const viewable = !new URL(req.url).searchParams.has("dl") && /^(application\/pdf|image\/(png|jpe?g|webp))$/.test(file.mime);
  return new Response(res.body, {
    headers: {
      "Content-Type": viewable ? file.mime : "application/octet-stream",
      "Content-Disposition": `${viewable ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
