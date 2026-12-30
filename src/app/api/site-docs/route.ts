import fs from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import { addSiteFile, removeSiteFile } from "@/lib/doc-sync";
import { refuseOthers, roleOfCaller, signIn } from "@/lib/admin-only";

// Site documents (site maps, measurements, fire exit layouts...) that the admin uploads for everyone (demo).
// Reading needs a login; only the Super Admin can write.
// ponytail: no DB, files kept as base64 in the JSON. Move to real storage with the backend.
const FILE = path.join(process.cwd(), "data", "site-docs.json");

type Item = { sid?: string; id: string; site: string; category: string; title: string; note: string; at: string; fileName: string; file: string };

const read = (): Item[] => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : []);
const write = (items: Item[]) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(items)); };
const fail = (error: string) => Response.json({ error }, { status: 400 });

export async function GET(req: Request) {
  await connection();
  if (!(await roleOfCaller(req))) return signIn();
  const id = new URL(req.url).searchParams.get("file");
  if (id) {
    const item = read().find((x) => x.id === id);
    if (!item) return new Response(null, { status: 404 });
    const [head, data] = item.file.split(",");
    const type = head.slice(5).split(";")[0];
    const viewable = !new URL(req.url).searchParams.has("dl") && /^(application\/pdf|image\/(png|jpe?g|webp))$/.test(type);
    return new Response(Buffer.from(data, "base64"), {
      headers: {
        "Content-Type": viewable ? type : "application/octet-stream",
        "Content-Disposition": `${viewable ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(item.fileName)}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  // the list is sent without the file data
  return Response.json(read().map(({ file: _file, ...x }) => x)); // eslint-disable-line @typescript-eslint/no-unused-vars
}

export async function POST(req: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON only.");
  const b = await req.json();
  if (!b.site?.trim() || !b.category?.trim() || !b.title?.trim() || !b.file) return fail("Site, category, title and file are required.");
  if (!String(b.file).startsWith("data:") || b.file.length > 7_000_000) return fail("File must be under 5 MB.");
  const items = read();
  const doc = { site: b.site.trim(), category: b.category.trim(), title: b.title.trim(), note: b.note?.trim() ?? "", at: new Date().toISOString(), fileName: b.fileName, file: b.file };
  let sid: string;
  try {
    sid = await addSiteFile(doc);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not save in the backend." }, { status: 502 });
  }
  items.unshift({ sid, id: crypto.randomUUID(), ...doc });
  write(items);
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  const id = new URL(req.url).searchParams.get("id");
  const items = read();
  const item = items.find((x) => x.id === id);
  if (!item) return fail("Document not found.");
  try {
    if (item.sid) await removeSiteFile(item.sid);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not save in the backend." }, { status: 502 });
  }
  write(items.filter((x) => x.id !== id));
  return Response.json({ ok: true });
}
