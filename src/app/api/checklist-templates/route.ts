import { promises as fs } from "fs";
import path from "path";
import { syncTemplates } from "@/lib/template-sync";

// Super Admin's checklist templates are saved in one JSON file, so the other dashboards (PM, team) can see them.
// GET: every dashboard can read (CORS open). PUT: Super Admin app only (same-origin) — no CORS header is sent, so writes from another origin will not work.
const FILE = path.join(process.cwd(), "data", "checklist-templates.json");

const readCors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };

export async function GET() {
  try {
    const items = JSON.parse(await fs.readFile(FILE, "utf8"));
    return Response.json({ items }, { headers: readCors });
  } catch {
    // Nothing saved yet: the client will use its own defaults
    return Response.json({ items: null }, { headers: readCors });
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: readCors });
}

export async function PUT(request: Request) {
  const { items } = await request.json().catch(() => ({ items: null }));
  if (!Array.isArray(items)) return Response.json({ error: "items must be an array" }, { status: 400 });
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2));
  try {
    await syncTemplates(items); // needs the signed-in Super Admin
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Saved, but not in the backend." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
