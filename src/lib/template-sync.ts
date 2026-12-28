// Server only: copies the saved checklist templates to the backend
import type { ChecklistTemplate } from "@/lib/checklist-templates";
import { send } from "@/lib/strapi";

export async function syncTemplates(items: ChecklistTemplate[]) {
  const have: { documentId: string; title: string }[] = (await send("GET", "/checklist-templates?pagination[pageSize]=100")).data;
  const left = new Map(have.map((t) => [t.title, t.documentId]));
  for (const t of items) {
    const data = {
      title: t.title, type: t.type.toLowerCase(), workType: t.workType, mandatory: t.mandatory,
      frequency: t.frequency.toLowerCase().replace(" ", "-"),
      points: t.points.map((p) => ({ text: p.text, needsPhoto: p.photo, required: p.required })),
    };
    const id = left.get(t.title);
    left.delete(t.title);
    if (id) await send("PUT", `/checklist-templates/${id}`, { data });
    else await send("POST", "/checklist-templates", { data });
  }
  for (const id of left.values()) await send("DELETE", `/checklist-templates/${id}`);
}
