// Server only: inspection checklists from the backend
import { cache } from "react";
import type { Checklist } from "@/types";
import { send } from "@/lib/strapi";

type ApiChecklist = {
  code: string; title: string; type: Checklist["type"] | null; stageName: string | null; location: string | null;
  points: { text: string; result: Checklist["items"][number]["result"] | null }[] | null;
  state: Checklist["status"] | null; submittedBy: string | null; submittedOn: string | null; remarks: string | null;
  createdAt: string; project: { slug: string; name: string } | null;
};

export const getChecklists = cache(async (): Promise<Checklist[]> => {
  const all: ApiChecklist[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await send("GET", `/checklists?populate[project]=true&populate[points]=true&sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=100`);
    all.push(...res.data);
    pages = res.meta.pagination.pageCount;
  }
  return all.map((c) => ({
    id: c.code, title: c.title, projectId: c.project?.slug ?? "", projectName: c.project?.name ?? "No site",
    type: c.type ?? "quality", stage: c.stageName ?? "", location: c.location ?? "",
    items: (c.points ?? []).map((p) => ({ text: p.text, result: p.result ?? "pending" })),
    status: c.state ?? "pending", submittedBy: c.submittedBy ?? "", submittedOn: c.submittedOn ?? c.createdAt.slice(0, 10),
    remarks: c.remarks ?? undefined,
  }));
});
