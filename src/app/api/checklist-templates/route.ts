import { syncTemplates } from "@/lib/template-sync";
import { readRows } from "@/lib/doc-read";
import { refuseOthers, roleOfCaller, signIn } from "@/lib/admin-only";

// Super Admin's checklist templates, kept in the backend so the other dashboards see them.
// GET: any signed-in user. PUT: the Super Admin only.
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).replace("-", " ") : "");

export async function GET(req: Request) {
  if (!(await roleOfCaller(req))) return signIn();
  try {
    const rows = await readRows(req, "/checklist-templates?populate[points]=true");
    const items = rows.map((t) => ({
      id: t.documentId, title: t.title, type: cap(t.type), workType: t.workType ?? "", mandatory: !!t.mandatory, frequency: cap(t.frequency),
      points: (t.points ?? []).map((p: { id: number; text: string; needsPhoto?: boolean; required?: boolean }) => ({ id: String(p.id), text: p.text, photo: !!p.needsPhoto, required: !!p.required })),
    }));
    // Nothing saved yet: the client uses its own list
    return Response.json({ items: items.length ? items : null });
  } catch {
    return Response.json({ items: null });
  }
}

export async function PUT(request: Request) {
  const refused = await refuseOthers();
  if (refused) return refused;
  const { items } = await request.json().catch(() => ({ items: null }));
  if (!Array.isArray(items)) return Response.json({ error: "items must be an array" }, { status: 400 });
  try {
    await syncTemplates(items); // needs the signed-in Super Admin
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not save in the backend." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
