import fs from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import { addRevision, addRoleFile } from "@/lib/doc-sync";
import { DOC_ROLE, refuseOthers, roleOfCaller, signIn } from "@/lib/admin-only";

// Documents / drawings that Super Admin allots to roles, saved in one file (demo).
// Reading needs a login; only the Super Admin can write.
// ponytail: no DB, files kept as base64 in the JSON. Move to real storage with the backend.
const FILE = path.join(process.cwd(), "data", "role-docs.json");

type Version = { rev: number; at: string; change: string; fileName: string; file: string };
type Item = Version & { sid?: string; id: string; site: string; role: string; title: string; note: string; old: Version[] };

const read = (): Item[] => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : []);
const fail = (error: string) => Response.json({ error }, { status: 400 });

export async function GET(req: Request) {
  await connection();
  const role = await roleOfCaller(req);
  if (!role) return signIn();
  // everyone except the Super Admin gets only what is allotted to their role
  const mine = () => read().filter((x) => role === "superadmin" || x.role === "all" || x.role === DOC_ROLE[role]);
  const id = new URL(req.url).searchParams.get("file");
  if (id) {
    const item = mine().find((x) => x.id === id);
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
  return Response.json(mine().map(({ file: _file, old: _old, ...x }) => x)); // eslint-disable-line @typescript-eslint/no-unused-vars
}

export async function POST(req: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON only.");
  const b = await req.json();
  if (b.file && (!String(b.file).startsWith("data:") || b.file.length > 7_000_000)) return fail("File must be under 5 MB.");
  const items = read();
  const at = new Date().toISOString();
  try {
  if (b.id) {
    const item = items.find((x) => x.id === b.id);
    if (!item) return fail("Document not found.");
    if (!b.file || !b.change?.trim()) return fail("New file and what changed are required.");
    if (item.sid) await addRevision(item.sid, { revision: item.rev + 1, change: b.change.trim(), at, fileName: b.fileName, file: b.file });
    const { rev, at: was, change, fileName, file } = item;
    item.old.push({ rev, at: was, change, fileName, file }); // old revisions are kept
    Object.assign(item, { rev: rev + 1, at, change: b.change.trim(), fileName: b.fileName, file: b.file });
  } else {
    if (!b.site?.trim() || !b.role || !b.title?.trim() || !b.file) return fail("Site, role, title and file are required.");
    const sid = await addRoleFile({ site: b.site.trim(), role: b.role, title: b.title.trim(), note: b.note?.trim() ?? "", at, fileName: b.fileName, file: b.file });
    items.unshift({ sid, id: crypto.randomUUID(), site: b.site.trim(), role: b.role, title: b.title.trim(), note: b.note?.trim() ?? "", rev: 1, at, change: "", fileName: b.fileName, file: b.file, old: [] });
  }
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not save in the backend." }, { status: 502 });
  }
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(items));
  return Response.json({ ok: true });
}
