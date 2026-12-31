"use server";

// Gate records from the backend, in the shape the gate screens use. What a role may not read stays empty.
import { cookies } from "next/headers";
import { STRAPI_URL, TOKEN_COOKIE } from "@/lib/strapi";
import type { GateData, GateEntry } from "@/components/gate/gate-feed";

/* eslint-disable @typescript-eslint/no-explicit-any */
const LATE_AFTER = "09:15";
const enc = encodeURIComponent;
const local = (at: string) => new Date(at).toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 16).replace(" ", "T");

async function call(path: string, method = "GET", data?: object) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) throw new Error("Please sign in again.");
  const res = await fetch(`${STRAPI_URL}/api${path}`, {
    method, cache: "no-store", body: data && JSON.stringify({ data }),
    headers: { Authorization: `Bearer ${token}`, ...(data && { "Content-Type": "application/json" }) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message ?? `Backend error ${res.status}`);
  return json;
}
// every page, up to the newest 1000: this is read every few seconds
async function list(path: string): Promise<any[]> {
  const rows: any[] = [];
  for (let page = 1, pages = 1; page <= Math.min(pages, 10); page++) {
    const res = await call(`${path}${path.includes("?") ? "&" : "?"}pagination[page]=${page}&pagination[pageSize]=100`);
    rows.push(...res.data);
    pages = res.meta?.pagination?.pageCount ?? 1;
  }
  return rows;
}

export async function savedGate(): Promise<GateData | null> {
  try {
    const role: string = (await call("/me")).role;
    const lead = role === "superadmin" || role === "project-manager";
    const firm = role === "contractor";
    const [sites, workers, passes, days, expected, blocked, reports] = await Promise.all([
      list("/projects?fields[0]=name&fields[1]=slug"),
      role === "store-keeper" ? [] : list("/workers?populate[contractor]=true"),
      firm ? [] : list("/gate-passes?populate[materials]=true&populate[worker]=true&populate[driverPhoto]=true&populate[vehiclePhoto]=true&populate[challanPhoto]=true&sort=inTime:desc"),
      firm ? list("/attendances?populate[worker]=true&sort=date:desc") : [],
      lead ? list("/expected-visitors?sort=day:desc") : [],
      lead ? list("/blocked-people?sort=createdAt:desc") : [],
      lead ? list("/gate-reports?populate[photo]=true&sort=createdAt:desc") : [],
    ]);
    const byCode = new Map(workers.map((w) => [w.code, w]));
    const entries: GateEntry[] = passes.map((p: any): GateEntry => {
      const inAt = local(p.inTime ?? p.createdAt);
      const kind: GateEntry["kind"] = p.kind === "labour" || p.kind === "visitor" ? p.kind : "vehicle";
      return {
        id: p.code, kind, status: p.state === "exited" ? "out" : (p.state ?? "inside"),
        personId: p.worker?.code, name: p.driverName, detail: p.company ?? "", inAt, outAt: p.outTime ? local(p.outTime) : undefined,
        by: p.enteredBy ?? "", outBy: p.exitedBy || undefined, note: p.remark || undefined, people: p.peopleCount ?? 1,
        late: kind === "labour" && inAt.slice(11) > LATE_AFTER,
        mobile: p.driverMobile || undefined, photo: p.driverPhoto?.url, meet: p.meet || undefined, purpose: p.purpose || undefined,
        badge: p.badge || undefined, vehicleNo: p.vehicleNo || undefined, vehicleType: p.vehicleType || undefined, licence: p.licence || undefined,
        challan: p.challan || undefined, challanPhoto: p.challanPhoto?.url, vehiclePhoto: p.vehiclePhoto?.url,
        materials: (p.materials ?? []).map((m: any) => ({ item: m.item, unit: m.unit ?? "", qty: m.qty == null ? "" : String(m.qty) })),
        materialOut: p.materialOut ?? undefined, corrections: p.corrections ?? undefined,
      };
    });
    for (const d of days) {
      const w = byCode.get(d.worker?.code);
      if (!w || !d.inTime) continue;
      const at = (t: string) => `${d.date}T${t.slice(0, 5)}`;
      entries.push({ id: `AT-${d.documentId}`, kind: "labour", status: d.outTime ? "out" : "inside", personId: w.code, name: w.name, detail: w.contractor?.name ?? "", inAt: at(d.inTime), outAt: d.outTime ? at(d.outTime) : undefined, by: "", people: 1, late: d.inTime.slice(0, 5) > LATE_AFTER });
    }
    return {
      site: sites.length === 1 ? sites[0].name : "All sites", siteId: sites[0]?.slug ?? "", lateAfter: LATE_AFTER, onDuty: "", now: local(new Date().toISOString()),
      workers: workers.map((w) => ({ id: w.code, name: w.name, contractor: w.contractor?.name ?? "Contractor", skill: w.skill ?? "Helper", phone: w.phone || undefined, kyc: w.kyc ?? "pending" })),
      entries,
      expected: expected.map((x) => ({ id: `S:${x.documentId}`, name: x.name, company: x.company ?? "", mobile: x.mobile || undefined, meet: x.meet ?? "", purpose: x.purpose ?? "", day: x.day, time: x.time?.slice(0, 5), by: x.by ?? "", status: x.state ?? "waiting" })),
      blacklist: blocked.filter((b) => !b.inactive).map((b) => ({ id: `S:${b.documentId}`, name: b.name || undefined, mobile: b.mobile || undefined, vehicleNo: b.vehicleNo || undefined, reason: b.reason, by: b.by ?? "", at: local(b.at ?? b.createdAt) })),
      issues: reports.map((r) => ({ id: r.code, kind: r.reportKind, where: r.place ?? "", text: r.text ?? "", photo: r.photo?.url ?? "", at: r.at ?? local(r.createdAt), by: r.by ?? "" })),
    };
  } catch {
    return null;
  }
}

// A saved photo as image data, because the browser never calls the backend itself
export async function gatePhoto(url: string): Promise<string> {
  if (!url.startsWith("/uploads/") || url.includes("..") || !(await cookies()).get(TOKEN_COOKIE)?.value) return "";
  try {
    const res = await fetch(`${STRAPI_URL}${url}`, { cache: "no-store" });
    if (!res.ok) return "";
    return `data:${res.headers.get("content-type") ?? "image/jpeg"};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return "";
  }
}

// Expected visitors and blocked people, set by the Project Manager (or the Super Admin)
export async function gateCommand(type: string, c: Record<string, any>): Promise<boolean> {
  const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  try {
    const path = type === "gate:expect" ? "/expected-visitors" : "/blocked-people";
    if (c.op !== "add") {
      await call(`${path}/${enc(String(c.id).replace(/^S:/, ""))}`, "PUT", type === "gate:expect" ? { state: "cancelled" } : { inactive: true });
      return true;
    }
    const sites = await list("/projects?fields[0]=name&fields[1]=slug");
    if (!sites.length) return false;
    const by = text(c.by, 60);
    if (type === "gate:expect") {
      const name = text(c.name, 80), day = text(c.day, 10), time = text(c.time, 5);
      const site = sites.length === 1 ? sites[0] : sites.find((s) => s.slug === c.siteSlug);
      if (!name || !day || !site) return false;
      // "Try again" must not add the same visitor twice
      const same = await list(`${path}?filters[name][$eq]=${enc(name)}&filters[day][$eq]=${day}&filters[state][$eq]=waiting`);
      if (same.length) return true;
      await call(path, "POST", { project: site.documentId, name, day, time: time ? `${time}:00.000` : null, company: text(c.company, 80), mobile: text(c.mobile, 20), meet: text(c.meet, 60), purpose: text(c.purpose, 120), by, state: "waiting" });
      return true;
    }
    const data = { name: text(c.name, 80), mobile: text(c.mobile, 20), vehicleNo: text(c.vehicleNo, 20).toUpperCase(), reason: text(c.reason, 200), by, at: new Date().toISOString() };
    if (!data.reason || !(data.name || data.mobile || data.vehicleNo)) return false;
    const blocked = await list(`${path}?populate[project]=true`);
    const same = (b: any, site: string) => !b.inactive && b.project?.documentId === site && (b.name ?? "") === data.name && (b.mobile ?? "") === data.mobile && (b.vehicleNo ?? "") === data.vehicleNo;
    for (const s of sites) {
      if (!blocked.some((b) => same(b, s.documentId))) await call(path, "POST", { ...data, project: s.documentId }); // blocked at every site of this login
    }
    return true;
  } catch {
    return false;
  }
}
