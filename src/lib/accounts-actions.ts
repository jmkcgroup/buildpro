"use server";

// Payment approval requests kept in the backend
import { send } from "@/lib/strapi";
import type { PayApproval } from "@/components/payments/accounts-feed";

/* eslint-disable @typescript-eslint/no-explicit-any */
const enc = encodeURIComponent;
const two = (n: number) => String(n).padStart(2, "0");
const local = (iso?: string) => {
  if (!iso) return undefined;
  const d = new Date(iso);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
};

export async function paymentApprovals(): Promise<PayApproval[] | null> {
  try {
    const rows: any[] = [];
    for (let page = 1, pages = 1; page <= pages; page++) {
      const res = await send("GET", `/payment-approvals?populate[project]=true&sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=100`);
      rows.push(...res.data);
      pages = res.meta?.pagination?.pageCount ?? 1;
    }
    return rows.map((r) => ({
      id: r.code, kind: r.kind, refId: r.refId, label: r.label, party: r.party ?? "", amount: Number(r.amount), detail: r.detail ?? undefined,
      siteId: r.project?.slug ?? "office", siteName: r.project?.name ?? "Head office",
      requestedBy: r.requestedBy ?? "", at: local(r.requestedAt ?? r.createdAt)!,
      status: r.state ?? "pending", decidedBy: r.decidedBy ?? undefined, decidedAt: local(r.decidedAt), remark: r.remark ?? undefined,
    }));
  } catch {
    return null;
  }
}

export async function decidePayment(code: string, action: "approve" | "reject", remark: string, by: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const row = (await send("GET", `/payment-approvals?filters[code][$eq]=${enc(code)}`)).data[0];
    if (!row || row.state !== "pending") return { ok: false, error: "This request is not waiting for a decision." };
    if (action === "reject" && !remark.trim()) return { ok: false, error: "A reason is needed to reject." };
    await send("PUT", `/payment-approvals/${row.documentId}`, {
      data: { state: action === "approve" ? "approved" : "rejected", decidedBy: by, decidedAt: new Date().toISOString(), remark: remark.trim() },
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}
