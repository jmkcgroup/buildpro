import { promises as fs } from "fs";
import path from "path";
import { syncTemplates } from "@/lib/template-sync";
import { refuseOthers, roleOfCaller, signIn } from "@/lib/admin-only";

// Super Admin's checklist templates are saved in one JSON file, so the other dashboards (PM, team) can see them.
// GET: any signed-in user. PUT: the Super Admin only.
const FILE = path.join(process.cwd(), "data", "checklist-templates.json");

export async function GET(req: Request) {
  if (!(await roleOfCaller(req))) return signIn();
  try {
    const items = JSON.parse(await fs.readFile(FILE, "utf8"));
    return Response.json({ items });
  } catch {
    // Nothing saved yet: the client will use its own defaults
    return Response.json({ items: null });
  }
}

export async function PUT(request: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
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
