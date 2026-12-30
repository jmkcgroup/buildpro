"use server";

// Stock records from the backend, in the shape the stock screens use
import { send } from "@/lib/strapi";
import { approve, buildLedger, currentStage, newRequestFlow, nowLocal, reasonTypes, reject, stageMeta, statusMeta, waitingText, type Allocation, type Movement, type StockRequest } from "@/lib/stock-flow";

/* eslint-disable @typescript-eslint/no-explicit-any */
const enc = encodeURIComponent;
const two = (n: number) => String(n).padStart(2, "0");
const local = (at?: string | null) => {
  if (!at) return "";
  const d = new Date(at);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
};
const iso = (at?: string) => (at ? new Date(at).toISOString() : null);
const title = (s?: string | null) => (s ? s[0].toUpperCase() + s.slice(1) : "Normal");
const message = (e: unknown) => (e instanceof Error ? e.message : "Could not reach the server.");

async function all(path: string): Promise<any[]> {
  const rows: any[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await send("GET", `${path}${path.includes("?") ? "&" : "?"}sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=100`);
    rows.push(...res.data);
    pages = res.meta?.pagination?.pageCount ?? 1;
  }
  return rows;
}
const REQUESTS = "/stock-requests?populate[project]=true&populate[log]=true&populate[invoice]=true";

const toRequest = (r: any): StockRequest => ({
  id: r.code, siteId: r.project?.slug ?? "", item: r.item, unit: r.unit ?? "", qty: Number(r.qty), reasonType: r.reasonType ?? reasonTypes[0], reason: r.reason ?? "",
  urgency: title(r.urgency) as StockRequest["urgency"], requestedBy: r.requestedBy ?? "", requesterRole: r.requesterRole, createdAt: local(r.log?.[0]?.at ?? r.createdAt),
  flow: r.flow?.length ? r.flow : newRequestFlow(), step: r.step ?? 0, status: r.state ?? "pending", overLimit: r.overLimit || undefined,
  log: (r.log ?? []).map((l: any) => ({ stage: l.stage, action: l.action, by: l.by, role: l.role, at: local(l.at), remark: l.remark ?? undefined })),
  issue: r.issuedQty == null ? undefined : { qty: Number(r.issuedQty), receiver: r.receiver, proof: r.dispatchProof, at: local(r.issuedAt), by: r.issuedBy },
  invoice: r.invoice ? { no: r.invoice.number, date: r.invoice.date, vendor: r.invoice.vendor, rate: Number(r.invoice.rate), gst: Number(r.invoice.gst), amount: Number(r.invoice.amount), note: r.invoice.note || undefined, paidOn: local(r.invoice.paidOn) || undefined, payRef: r.invoice.payRef || undefined } : undefined,
});

const me = async () => (await send("GET", "/me")) as { role: string };
const stageFor = (role: string) => (role === "superadmin" ? ("superadmin" as const) : ("pm" as const));

export async function savedStock() {
  try {
    const [user, projects, requestRows, allocationRows, movementRows, materialRows, planRows] = await Promise.all([
      me(), all("/projects?fields[0]=name&fields[1]=slug"), all(REQUESTS), all("/allocations?populate[project]=true"),
      all("/movements?populate[project]=true"), all("/materials"), all("/site-stock-plans?populate[project]=true"),
    ]);
    const names = new Map<string, string>(projects.map((p) => [p.slug, p.name]));
    const siteName = (id: string) => names.get(id) ?? id;
    const requests = requestRows.map(toRequest);
    const allocations: Allocation[] = allocationRows.map((r) => ({ id: r.code, siteId: r.project?.slug ?? "", item: r.item, unit: r.unit ?? "", qty: Number(r.qty), note: r.note ?? "", by: r.givenBy ?? "", at: local(r.givenAt ?? r.createdAt) }));
    const movements = movementRows.map((r) => ({ id: r.code ?? r.documentId, type: r.movementType === "used" ? "adjustment" : r.movementType, siteId: r.project?.slug ?? "", item: r.item, unit: r.unit ?? "", qty: Number(r.qty), dir: r.direction ?? 1, ref: r.reference ?? "", note: r.note ?? "", by: r.doneBy ?? "", at: local(r.doneAt ?? r.createdAt) })) as Movement[];
    const ledger = buildLedger(allocations, movements, requests);
    const balance = (siteId: string, item: string) => ledger.find((x) => x.siteId === siteId && x.item === item)?.balance ?? 0;
    const waiting = stageFor(user.role);
    return {
      central: materialRows.map((m) => ({ id: m.name, name: m.name, unit: m.unit ?? "", qty: Number(m.stockQty ?? 0), minQty: Number(m.minQty ?? 0) })),
      ledger: ledger.map((r) => ({ ...r, siteName: siteName(r.siteId) })),
      plans: planRows.map((p) => ({ id: p.code, siteId: p.project?.slug ?? "", siteName: p.project?.name ?? "", requestedBy: p.requestedBy ?? "", at: p.requestedAt ?? local(p.createdAt), note: p.note || undefined, stage: p.stage ?? "check", items: p.items ?? [], invoice: p.invoice ?? undefined })),
      sites: projects.map((p) => ({ id: p.slug as string, name: p.name as string })),
      reasonTypes,
      approvals: requests.filter((r) => currentStage(r) === waiting).map((r) => ({ id: r.id, siteName: siteName(r.siteId), item: r.item, unit: r.unit, qty: r.qty, reason: r.reason, urgency: r.urgency, requestedBy: r.requestedBy, createdAt: r.createdAt, siteBalance: balance(r.siteId, r.item) })),
      allocations,
      siteRequests: requests.map((r) => ({ id: r.id, siteId: r.siteId, item: r.item, unit: r.unit, qty: r.qty, reasonType: r.reasonType, reason: r.reason, requestedBy: r.requestedBy, createdAt: r.createdAt, status: r.status, overLimit: r.overLimit, issue: r.issue ? { qty: r.issue.qty } : undefined, invoice: r.invoice ? { amount: r.invoice.amount, paidOn: r.invoice.paidOn } : undefined })),
      requests: requests.map((r) => ({ id: r.id, siteName: siteName(r.siteId), item: r.item, unit: r.unit, qty: r.qty, requestedBy: r.requestedBy, reason: r.reason, reasonType: r.reasonType, urgency: r.urgency, createdAt: r.createdAt, statusKey: r.status, status: statusMeta[r.status].label, waiting: waitingText(r), stage: currentStage(r) ? stageMeta[currentStage(r)!].short : "" })),
    };
  } catch {
    return null;
  }
}

type Reply = { ok: boolean; error?: string };

export async function stockCommand(type: string, body: Record<string, any>): Promise<Reply> {
  try {
    const role = (await me()).role;
    const by = String(body.by ?? "").trim();
    const project = async (filter: string) => (await send("GET", `/projects?${filter}&fields[0]=name`)).data[0]?.documentId;
    if (type === "stock:decide") {
      const row = (await send("GET", `${REQUESTS}&filters[code][$eq]=${enc(body.id)}`)).data[0];
      const r = row && toRequest(row);
      const remark = String(body.remark ?? "").trim();
      if (!r || currentStage(r) !== stageFor(role)) return { ok: false, error: "This request is not waiting for you." };
      if (body.action === "reject" && !remark) return { ok: false, error: "A reason is needed to reject." };
      const actor = { role: stageFor(role), by, at: nowLocal() };
      const next = body.action === "approve" ? approve(r, actor, remark) : reject(r, actor, remark);
      await send("PUT", `/stock-requests/${row.documentId}`, { data: { step: next.step, state: next.status, log: next.log.map((l) => ({ stage: l.stage, action: l.action, by: l.by, role: l.role, at: iso(l.at), remark: l.remark ?? "" })) } });
      return { ok: true };
    }
    if (type === "stock:request") {
      const site = await project(`filters[slug][$eq]=${enc(body.siteId)}`);
      const [item] = (await send("GET", `/materials?filters[name][$eq]=${enc(body.item)}`)).data;
      const qty = Number(body.qty), reason = String(body.reason ?? "").trim();
      if (!site || !body.item || !(qty > 0) || !reason) return { ok: false, error: "Site, material, quantity and reason are needed." };
      await send("POST", "/stock-requests", { data: {
        code: `SR-${Date.now().toString(36).toUpperCase()}`, project: site, item: body.item, unit: item?.unit ?? body.unit ?? "", qty, reasonType: body.reasonType ?? reasonTypes[0], reason,
        urgency: String(body.urgency ?? "Normal").toLowerCase(), requestedBy: by, requesterRole: "pm", log: [{ stage: "request", action: "requested", by, role: "pm", at: new Date().toISOString(), remark: reason }],
      } });
      return { ok: true };
    }
    if (type === "stock:plan") {
      const site = await project(`filters[name][$eq]=${enc(body.siteName)}`);
      if (!site) return { ok: false, error: "Save the site first." };
      const units = new Map((await all("/materials")).map((m) => [m.name, m.unit]));
      const items = (body.items as { item: string; unit?: string; qty: number }[]).filter((x) => Number(x.qty) > 0).map((x) => ({ item: x.item, unit: x.unit ?? units.get(x.item) ?? "", qty: Number(x.qty), give: Number(x.qty) }));
      if (!items.length) return { ok: false, error: "At least one material is needed." };
      const at = nowLocal();
      await send("POST", "/site-stock-plans", { data: { code: `SP-${Date.now().toString(36).toUpperCase()}`, project: site, requestedBy: by, requestedAt: at, note: body.note ?? "", items, stage: "check", log: [{ step: "request", action: "requested", by, at, remark: body.note }] } });
      return { ok: true };
    }
    return { ok: false, error: "Unknown command." };
  } catch (e) {
    return { ok: false, error: message(e) };
  }
}
