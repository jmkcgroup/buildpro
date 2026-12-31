// Server only: the gate entries of one site from the backend, in the shape the gate screens use
import type { GateData, GateEntry } from "@/components/gate/gate-feed";
import { getContractorData } from "@/lib/contractors";
import { send } from "@/lib/strapi";
import { getWorkforce } from "@/lib/workforce";

const LATE_AFTER = "09:15";
const local = (at: string) => new Date(at).toLocaleString("sv-SE").slice(0, 16).replace(" ", "T");

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function getGateData(siteId?: string): Promise<{ data: GateData; photos: Record<string, string> }> {
  const sites: any[] = (await send("GET", "/projects?fields[0]=name&fields[1]=slug&pagination[pageSize]=100")).data;
  const site = siteId ? sites.find((s) => s.documentId === siteId) : sites[0];
  if (!site) throw new Error(siteId ? "Site not found." : "No sites yet.");

  const [res, { workers }, { contractors }] = await Promise.all([
    send("GET", `/gate-passes?filters[project][documentId][$eq]=${encodeURIComponent(site.documentId)}&populate[driverPhoto]=true&populate[vehiclePhoto]=true&populate[challanPhoto]=true&populate[materials]=true&populate[worker]=true&sort=inTime:desc&pagination[pageSize]=200`),
    getWorkforce(),
    getContractorData(),
  ]);
  const contractorName = new Map(contractors.map((c) => [c.id, c.name]));
  const photos: Record<string, string> = {};
  // the photo's address is also its id
  const photo = (file: { url: string } | null) => (file ? (photos[file.url] = file.url) : undefined);

  const entries: GateEntry[] = res.data.map((p: any): GateEntry => {
    const inAt = local(p.inTime ?? p.createdAt);
    const kind: GateEntry["kind"] = p.kind === "labour" || p.kind === "visitor" ? p.kind : "vehicle";
    return {
      id: p.code, kind, status: p.state === "exited" ? "out" : (p.state ?? "inside"),
      personId: p.worker?.code, name: p.driverName, detail: p.company ?? "", inAt, outAt: p.outTime ? local(p.outTime) : undefined,
      by: p.enteredBy ?? "", outBy: p.exitedBy || undefined, note: p.remark || undefined, people: p.peopleCount ?? 1,
      late: kind === "labour" && inAt.slice(11, 16) > LATE_AFTER,
      mobile: p.driverMobile || undefined, aadhaarLast4: p.aadhaarMasked?.slice(-4) || undefined,
      photo: photo(p.driverPhoto), vehiclePhoto: photo(p.vehiclePhoto), challanPhoto: photo(p.challanPhoto),
      meet: p.meet || undefined, purpose: p.purpose || undefined, badge: p.badge || undefined, badgeReturned: p.badgeReturned ?? undefined,
      helmets: p.helmets ?? undefined, helmetsReturned: p.helmetsReturned ?? undefined,
      vehicleNo: p.vehicleNo || undefined, vehicleType: p.vehicleType || undefined, licence: p.licence || undefined, challan: p.challan || undefined,
      materials: p.materials?.map((m: any) => ({ item: m.item, unit: m.unit ?? "", qty: m.qty == null ? "" : String(m.qty) })),
      materialOut: p.materialOut ?? undefined, corrections: p.corrections ?? undefined,
    };
  });

  const data: GateData = {
    site: site.name, siteId: site.slug, lateAfter: LATE_AFTER, onDuty: entries[0]?.by || "—", now: local(new Date().toISOString()),
    workers: workers.filter((w) => w.projectId === site.slug).map((w) => ({ id: w.id, name: w.name, contractor: contractorName.get(w.contractorId) ?? "—", skill: w.skill, kyc: w.kyc })),
    entries,
  };
  return { data, photos };
}
