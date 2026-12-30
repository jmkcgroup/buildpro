// Server only: workers, attendance and replacement requests from the backend
import { cache } from "react";
import type { AttendanceStatus, ReplacementRequest, Worker } from "@/types";
import { send } from "@/lib/strapi";

type Ref = { documentId: string } | null;
type Site = { slug: string } | null;

async function all(path: string) {
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const rows: any[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await send("GET", `${path}&pagination[page]=${page}&pagination[pageSize]=100`);
    rows.push(...res.data);
    pages = res.meta.pagination.pageCount;
  }
  return rows;
}

export const getWorkforce = cache(async () => {
  const [people, days, requests] = await Promise.all([
    all("/workers?populate[project]=true&populate[contractor]=true&populate[photo]=true&sort=createdAt:asc"),
    all("/attendances?populate[worker]=true&sort=date:asc"),
    all("/replacement-requests?populate[project]=true&populate[contractor]=true&sort=raisedOn:desc"),
  ]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const workers: Worker[] = people.map((w: { documentId: string; code: string; name: string; project: Site; contractor: Ref; skill: Worker["skill"] | null; kyc: Worker["kyc"] | null; photo: { url: string } | null; age: number | null; phone: string | null; address: string | null }) => {
    const base = { workerId: w.code, projectId: w.project?.slug ?? "", contractorId: w.contractor?.documentId ?? "" };
    const history = days
      .filter((a: { worker: Ref }) => a.worker?.documentId === w.documentId)
      .map((a: { date: string; state: AttendanceStatus | null; inTime: string | null; outTime: string | null; wage: number | null }) => ({
        ...base, date: a.date, status: a.state ?? "present", inTime: a.inTime?.slice(0, 5), outTime: a.outTime?.slice(0, 5), wage: Number(a.wage ?? 0),
      }));
    const now = history.find((h) => h.date === today);
    return {
      id: w.code, name: w.name, projectId: base.projectId, contractorId: base.contractorId, skill: w.skill ?? "Helper",
      kyc: w.kyc ?? "pending", photo: w.photo?.url, age: w.age ?? undefined, phone: w.phone ?? undefined, address: w.address ?? undefined,
      status: now?.status ?? "absent", inTime: now?.inTime, outTime: now?.outTime, wage: now?.wage ?? 0, history,
    };
  });
  const replacements: ReplacementRequest[] = requests.map((r: { documentId: string; project: Site; contractor: Ref; workerName: string; reason: string | null; raisedOn: string | null }) => ({
    id: r.documentId, projectId: r.project?.slug ?? "", contractorId: r.contractor?.documentId ?? "",
    workerName: r.workerName, reason: r.reason ?? "", raisedOn: r.raisedOn ?? today,
  }));
  return { workers, replacements };
});
