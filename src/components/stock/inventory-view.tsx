"use client";

import { useState } from "react";
import { Check, Eye, X } from "lucide-react";
import { fmtDT, isLow } from "@/lib/stock-flow";
import { appConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Empty, fieldClass, td, th, tableWrap } from "./ui";
import { noAnswer, useInventory, type PlanStatus } from "./inventory-feed";

const planLabel: Record<PlanStatus, { text: string; tone: string }> = {
  check: { text: "With Stock Keeper", tone: "bg-warning/10 text-warning" },
  bill: { text: "With Accountant (billing)", tone: "bg-info/10 text-info" },
  dispatch: { text: "Billed, going to site", tone: "bg-info/10 text-info" },
  done: { text: "Sent to site", tone: "bg-success/10 text-success" },
  rejected: { text: "Rejected", tone: "bg-danger/10 text-danger" },
};

function Approval({ a }: { a: NonNullable<ReturnType<typeof useInventory>["data"]>["approvals"][number] }) {
  const { command } = useInventory();
  const [remark, setRemark] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function decide(action: "approve" | "reject") {
    if (action === "reject" && !remark.trim()) return setErr("Please write a reason to reject.");
    setBusy(true);
    const r = await command("stock:decide", { id: a.id, action, remark: remark.trim(), by: appConfig.currentUser.name });
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Could not save.");
  }

  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{a.id} · {a.qty} {a.unit} {a.item} · {a.siteName}</p>
          <p className="text-xs text-muted">{a.requestedBy} · {fmtDT(a.createdAt)} · {a.urgency} · site balance {a.siteBalance} {a.unit}</p>
          <p className="mt-1 text-sm">{a.reason}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input value={remark} onChange={(e) => { setRemark(e.target.value); setErr(""); }} placeholder="Remark (needed to reject)" className={cn(fieldClass, "max-w-xs")} />
        <button disabled={busy} onClick={() => decide("approve")} className={buttonStyles("primary")}><Check size={16} /> Approve</button>
        <button disabled={busy} onClick={() => decide("reject")} className={buttonStyles("outline", "text-danger")}><X size={16} /> Reject</button>
      </div>
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
    </li>
  );
}

// Superadmin: sees all stock of the Stock Inventory dashboard, cannot change it.
export function InventoryView() {
  const { data, slow } = useInventory();

  return (
    <>
      <PageHeader title="Stock Inventory" description="All stock managed by the Store Keeper. View only. You can approve requests and send a stock plan for a new site." />
      <p className="mb-5 inline-flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-1.5 text-xs text-muted"><Eye size={14} /> View only. Stock is changed by the Store Keeper and the Accountant.</p>

      {!data ? (
        <p role="status" className="rounded-xl border border-border bg-surface px-4 py-10 text-center text-sm text-muted">{slow ? noAnswer : "Loading stock data…"}</p>
      ) : (
        <div className="space-y-8">
          {data.approvals.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold">Waiting for your approval ({data.approvals.length})</h2>
              <ul className="space-y-3">{data.approvals.map((a) => <Approval key={a.id} a={a} />)}</ul>
            </section>
          )}

          <section>
            <h2 className="mb-2 text-sm font-semibold">Central stock (godown)</h2>
            <div className={tableWrap}>
              {data.central.length === 0 ? <Empty text="No material in the godown yet." /> : (
                <table className="w-full text-sm">
                  <thead className="bg-surface-muted text-left text-xs text-muted"><tr><th className={th}>Material</th><th className={cn(th, "text-right")}>In godown</th><th className={cn(th, "text-right")}>Minimum</th><th className={th}>Status</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {data.central.map((m) => {
                      const low = m.qty <= m.minQty;
                      return (
                        <tr key={m.id}>
                          <td className={cn(td, "font-medium")}>{m.name}</td>
                          <td className={cn(td, "text-right tabular-nums")}>{m.qty.toLocaleString("en-IN")} {m.unit}</td>
                          <td className={cn(td, "text-right tabular-nums text-muted")}>{m.minQty ? m.minQty.toLocaleString("en-IN") : "—"}</td>
                          <td className={td}><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", low ? "bg-danger/10 text-danger" : "bg-success/10 text-success")}>{low ? "Low stock" : "OK"}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold">New site stock plans</h2>
            <div className={tableWrap}>
              {data.plans.length === 0 ? <Empty text="No plan sent yet. When you create a new site, its material plan goes to the Stock Keeper." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <tbody className="divide-y divide-border">
                      {data.plans.map((p) => (
                        <tr key={p.id}>
                          <td className={td}><p className="font-medium">{p.id} · {p.siteName}</p><p className="text-xs text-muted">{p.items.map((i) => `${p.stage === "check" ? i.qty : i.give} ${i.unit} ${i.item}`).join(", ")}</p></td>
                          <td className={td}><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", planLabel[p.stage].tone)}>{planLabel[p.stage].text}</span></td>
                          <td className={cn(td, "text-right text-xs text-muted")}>{p.requestedBy}<br />{fmtDT(p.at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold">Site stock</h2>
            <div className={tableWrap}>
              {data.ledger.length === 0 ? <Empty text="No stock allocated to any site yet." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-surface-muted text-left text-xs text-muted"><tr><th className={th}>Site</th><th className={th}>Material</th><th className={cn(th, "text-right")}>Allocated</th><th className={cn(th, "text-right")}>Used</th><th className={cn(th, "text-right")}>Balance</th></tr></thead>
                    <tbody className="divide-y divide-border">
                      {data.ledger.map((r) => (
                        <tr key={r.siteId + r.item}>
                          <td className={td}>{r.siteName}</td><td className={td}>{r.item}</td>
                          <td className={cn(td, "text-right tabular-nums")}>{r.allocated + r.received}</td>
                          <td className={cn(td, "text-right tabular-nums")}>{r.issued}</td>
                          <td className={cn(td, "text-right tabular-nums font-semibold", isLow(r) && "text-danger")}>{r.balance} {r.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold">Site stock requests</h2>
            <div className={tableWrap}>
              {data.requests.length === 0 ? <Empty text="No requests." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <tbody className="divide-y divide-border">
                      {data.requests.map((r) => (
                        <tr key={r.id}>
                          <td className={td}><p className="font-medium">{r.id} · {r.qty} {r.unit} {r.item}</p><p className="text-xs text-muted">{r.siteName} · {r.requestedBy}</p></td>
                          <td className={cn(td, "text-right text-xs text-muted")}>{r.waiting}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
