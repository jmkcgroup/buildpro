import { connection } from "next/server";
import { addSiteFile, removeSiteFile } from "@/lib/doc-sync";
import { readRows, sendFile } from "@/lib/doc-read";
import { refuseOthers, roleOfCaller, signIn } from "@/lib/admin-only";

// Site documents (site maps, measurements, fire exit layouts...) that the Super Admin uploads for a site.
// Reading needs a login; only the Super Admin can write.
const PATH = "/site-files?populate[project]=true&populate[file]=true";
const fail = (error: string, status = 400) => Response.json({ error }, { status });
const message = (e: unknown) => (e instanceof Error ? e.message : "Could not reach the backend.");

export async function GET(req: Request) {
  await connection();
  if (!(await roleOfCaller(req))) return signIn();
  try {
    const rows = await readRows(req, PATH);
    const id = new URL(req.url).searchParams.get("file");
    if (id) return sendFile(req, rows.find((x) => x.documentId === id)?.file);
    return Response.json(rows.map((x) => ({
      id: x.documentId, site: x.project?.name ?? "", category: x.category, title: x.title, note: x.note ?? "",
      at: x.createdAt, fileName: x.file?.name ?? "",
    })));
  } catch (e) {
    return fail(message(e), 502);
  }
}

export async function POST(req: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON only.");
  const b = await req.json();
  if (!b.site?.trim() || !b.category?.trim() || !b.title?.trim() || !b.file) return fail("Site, category, title and file are required.");
  if (!String(b.file).startsWith("data:") || b.file.length > 7_000_000) return fail("File must be under 5 MB.");
  try {
    const sites = await readRows(req, `/projects?filters[name][$eq]=${encodeURIComponent(b.site.trim())}&fields[0]=name`);
    if (!sites.length) return fail("Choose a saved site from the list.");
    await addSiteFile({ site: b.site.trim(), category: b.category.trim(), title: b.title.trim(), note: b.note?.trim() ?? "", at: new Date().toISOString(), fileName: b.fileName, file: b.file });
  } catch (e) {
    return fail(message(e), 502);
  }
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fail("Document not found.");
  try {
    await removeSiteFile(id);
  } catch (e) {
    return fail(message(e), 502);
  }
  return Response.json({ ok: true });
}
