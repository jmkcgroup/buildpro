import { connection } from "next/server";
import { addRevision, addRoleFile } from "@/lib/doc-sync";
import { readRows, sendFile } from "@/lib/doc-read";
import { refuseOthers, roleOfCaller, signIn } from "@/lib/admin-only";

// Documents / drawings that the Super Admin allots to roles.
// Reading needs a login (the backend gives each role only its own); only the Super Admin can write.
const PATH = "/role-files?populate[project]=true&populate[revisions][populate]=file";
const fail = (error: string, status = 400) => Response.json({ error }, { status });
const message = (e: unknown) => (e instanceof Error ? e.message : "Could not reach the backend.");

/* eslint-disable @typescript-eslint/no-explicit-any */
const latest = (x: any) => [...(x.revisions ?? [])].sort((a, b) => b.revision - a.revision)[0];

export async function GET(req: Request) {
  await connection();
  if (!(await roleOfCaller(req))) return signIn();
  try {
    const rows = await readRows(req, PATH);
    const id = new URL(req.url).searchParams.get("file");
    if (id) return sendFile(req, latest(rows.find((x) => x.documentId === id) ?? {})?.file);
    return Response.json(rows.map((x) => {
      const r = latest(x);
      return {
        id: x.documentId, site: x.project?.name ?? "", role: x.targetRole, title: x.title, note: x.note ?? "",
        rev: r?.revision ?? 1, at: r?.at ?? x.createdAt, change: r?.change ?? "", fileName: r?.file?.name ?? "",
      };
    }));
  } catch (e) {
    return fail(message(e), 502);
  }
}

export async function POST(req: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON only.");
  const b = await req.json();
  if (b.file && (!String(b.file).startsWith("data:") || b.file.length > 7_000_000)) return fail("File must be under 5 MB.");
  const at = new Date().toISOString();
  try {
    if (b.id) {
      if (!b.file || !b.change?.trim()) return fail("New file and what changed are required.");
      const item = (await readRows(req, PATH)).find((x) => x.documentId === b.id);
      if (!item) return fail("Document not found.");
      await addRevision(b.id, { revision: (latest(item)?.revision ?? 0) + 1, change: b.change.trim(), at, fileName: b.fileName, file: b.file });
    } else {
      if (!b.site?.trim() || !b.role || !b.title?.trim() || !b.file) return fail("Site, role, title and file are required.");
      await addRoleFile({ site: b.site.trim(), role: b.role, title: b.title.trim(), note: b.note?.trim() ?? "", at, fileName: b.fileName, file: b.file });
    }
  } catch (e) {
    return fail(message(e), 502);
  }
  return Response.json({ ok: true });
}
