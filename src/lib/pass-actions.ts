"use server";

// Gate passes of the Gate Pass page, read and written in the backend
import { send } from "@/lib/strapi";
import type { GatePass } from "@/data/gate-pass";

/* eslint-disable @typescript-eslint/no-explicit-any */
const two = (n: number) => String(n).padStart(2, "0");
const local = (at?: string | null) => {
  if (!at) return undefined;
  const d = new Date(at);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
};
const iso = (at?: string) => (at ? new Date(at).toISOString() : null);
const message = (e: unknown) => (e instanceof Error ? e.message : "Could not reach the server.");

export async function pullPasses(): Promise<{ rows?: GatePass[]; error?: string }> {
  try {
    const found: any[] = [];
    for (let page = 1, pages = 1; page <= Math.min(pages, 10); page++) {
      const res = await send("GET", `/gate-passes?populate[project]=true&populate[materials]=true&filters[kind][$ne]=labour&sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=100`);
      found.push(...res.data);
      pages = res.meta?.pagination?.pageCount ?? 1;
    }
    return {
      rows: found.map((r: any) => ({
        id: r.code, kind: r.kind === "vehicle" ? "material" : r.kind, siteId: r.project?.slug ?? "", company: r.company ?? "", vehicleNo: r.vehicleNo || undefined,
        vehicleType: r.vehicleType || undefined, driverName: r.driverName, driverMobile: r.driverMobile ?? "", aadhaar: r.aadhaarMasked || undefined, licence: r.licence || undefined,
        companyCard: r.companyCard || undefined, materials: (r.materials ?? []).map((m: any) => ({ item: m.item, unit: m.unit ?? "", qty: m.qty == null ? "" : String(m.qty) })),
        challan: r.challan || undefined, peopleCount: r.peopleCount ?? 1, peopleNames: r.peopleNames || undefined, purpose: r.purpose || undefined,
        inTime: local(r.inTime ?? r.createdAt)!, outTime: local(r.outTime), verified: !!r.verified, verifiedBy: r.verifiedBy ?? "",
        status: r.state === "cancelled" ? "rejected" : (r.state ?? "inside"), remark: r.remark || undefined,
      })),
    };
  } catch (e) {
    return { error: message(e) };
  }
}

export async function pushPass(p: GatePass): Promise<string> {
  try {
    const project = (await send("GET", `/projects?filters[slug][$eq]=${encodeURIComponent(p.siteId)}&fields[0]=name`)).data[0]?.documentId;
    const data = {
      code: p.id, kind: p.kind, project, company: p.company, vehicleNo: p.vehicleNo ?? "", vehicleType: p.vehicleType ?? "", driverName: p.driverName, driverMobile: p.driverMobile,
      aadhaarMasked: p.aadhaar ? `XXXX${p.aadhaar.slice(-4)}` : "", licence: p.licence ?? "", companyCard: p.companyCard ?? "",
      materials: p.materials.map((m) => ({ item: m.item, unit: m.unit, qty: Number.parseFloat(m.qty) || null })),
      challan: p.challan ?? "", peopleCount: p.peopleCount, peopleNames: p.peopleNames ?? "", purpose: p.purpose ?? "",
      inTime: iso(p.inTime), outTime: iso(p.outTime), verified: p.verified, verifiedBy: p.verifiedBy, remark: p.remark ?? "", state: p.status,
    };
    const [old] = (await send("GET", `/gate-passes?filters[code][$eq]=${encodeURIComponent(p.id)}`)).data;
    if (old) await send("PUT", `/gate-passes/${old.documentId}`, { data });
    else await send("POST", "/gate-passes", { data });
    return "";
  } catch (e) {
    return message(e);
  }
}
