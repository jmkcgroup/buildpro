// Server only: every document the Super Admin adds is also saved in the backend.
// The shared JSON files stay, because the other dashboards read from them.
import { cookies } from "next/headers";
import { send, STRAPI_URL, TOKEN_COOKIE } from "@/lib/strapi";

async function upload(dataUrl: string, fileName: string): Promise<number> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) throw new Error("Please sign in again.");
  const form = new FormData();
  form.append("files", await (await fetch(dataUrl)).blob(), fileName);
  const res = await fetch(`${STRAPI_URL}/api/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
  if (!res.ok) throw new Error(res.status === 401 ? "Please sign in again." : `Could not upload the file (${res.status}).`);
  return (await res.json())[0].id;
}

// a site that is not saved yet has no project; saveSite links it afterwards
async function projectId(name: string): Promise<string | undefined> {
  return (await send("GET", `/projects?filters[name][$eq]=${encodeURIComponent(name)}&fields[0]=name`)).data[0]?.documentId;
}

type Doc = { site: string; title: string; note: string; fileName: string; file: string; at: string };

export async function addSiteFile(d: Doc & { category: string }): Promise<string> {
  const data = { project: await projectId(d.site), category: d.category, title: d.title, note: d.note, file: await upload(d.file, d.fileName) };
  return (await send("POST", "/site-files", { data })).data.documentId;
}

export async function removeSiteFile(id: string) {
  await send("DELETE", `/site-files/${encodeURIComponent(id)}`);
}

type Revision = { id: number; revision: number; change: string | null; at: string | null; file: { id: number } | null };

export async function addRoleFile(d: Doc & { role: string }): Promise<string> {
  const data = {
    project: await projectId(d.site), targetRole: d.role, title: d.title, note: d.note,
    revisions: [{ revision: 1, change: "", at: d.at, file: await upload(d.file, d.fileName) }],
  };
  return (await send("POST", "/role-files", { data })).data.documentId;
}

export async function addRevision(id: string, r: { revision: number; change: string; at: string; fileName: string; file: string }) {
  const path = `/role-files/${encodeURIComponent(id)}`;
  const old: Revision[] = (await send("GET", `${path}?populate[revisions][populate]=file`)).data.revisions ?? [];
  // a repeatable component is replaced as a whole, so the earlier ones are sent again
  const kept = old.map((x) => ({ id: x.id, revision: x.revision, change: x.change, at: x.at, file: x.file?.id }));
  await send("PUT", path, { data: { revisions: [...kept, { revision: r.revision, change: r.change, at: r.at, file: await upload(r.file, r.fileName) }] } });
}
