// Server only: contractors, their sites and contracts from the backend
import type { Contract, ContractorSummary } from "@/types";
import { getIssues, send } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";

type Ref = { documentId: string } | null;
type Site = { slug: string; name: string } | null;

const all = async <T,>(path: string): Promise<T[]> =>
  (await send("GET", `${path}${path.includes("?") ? "&" : "?"}pagination[pageSize]=100`)).data;
const POPULATE = "?populate[contractor]=true&populate[project]=true";

export async function getContractorData() {
  const [list, assigned, rows, issues] = await Promise.all([
    all<{ documentId: string; name: string; trade: string | null; phone: string | null; rating: number | null }>("/contractors"),
    all<{ contractor: Ref; project: Site; behindSchedule: boolean | null }>(`/assignments${POPULATE}`),
    all<{ documentId: string; code: string | null; contractor: Ref; project: Site; contractType: string | null; scope: string | null; valueLakh: number | null; paidLakh: number | null; startDate: string | null; endDate: string | null; state: Contract["status"] | null }>(`/contracts${POPULATE}`),
    getIssues(),
  ]);
  const { workers } = await getWorkforce();
  const projectNames: Record<string, string> = {};
  for (const r of [...assigned, ...rows]) if (r.project) projectNames[r.project.slug] = r.project.name;

  const contracts: Contract[] = rows.map((c) => {
    const type = (c.contractType ?? "item-rate").replace(/-/g, " ");
    return {
      id: c.code ?? c.documentId, contractorId: c.contractor?.documentId ?? "", projectId: c.project?.slug ?? "",
      type: (type[0].toUpperCase() + type.slice(1)) as Contract["type"], scope: c.scope ?? "",
      valueLakh: c.valueLakh ?? 0, paidLakh: c.paidLakh ?? 0, startDate: c.startDate ?? "", endDate: c.endDate ?? "",
      status: c.state ?? "active",
    };
  });

  const contractors: ContractorSummary[] = list.map((c) => ({
    id: c.documentId, name: c.name, trade: c.trade ?? "", phone: c.phone ?? "", rating: c.rating ?? 0,
    projects: assigned.flatMap((a) => (a.contractor?.documentId === c.documentId && a.project ? [{ id: a.project.slug, name: a.project.name, behind: !!a.behindSchedule }] : [])),
    workersToday: workers.filter((w) => w.contractorId === c.documentId && w.status !== "absent").length,
    openIssues: issues.filter((i) => i.assignedTo === c.name && (i.status === "open" || i.status === "in-progress")).length,
    contracts: contracts.filter((k) => k.contractorId === c.documentId),
  }));
  return { contractors, contracts, projectNames };
}
