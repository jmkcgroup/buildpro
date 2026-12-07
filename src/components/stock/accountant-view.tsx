"use client";

import { useState } from "react";
import { currentStage, money, type StockRequest } from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { RequestDrawer } from "./request-drawer";
import { RequestTable, siteName } from "./request-table";
import { Empty, Tabs, td, th, tableWrap } from "./ui";

type Tab = "approvals" | "billing" | "ledger" | "due";

function InvoiceTable({ rows, onOpen, empty }: { rows: StockRequest[]; onOpen: (id: string) => void; empty: string }) {
  return (
    <div className={tableWrap}>
      {rows.length === 0 ? <Empty text={empty} /> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr><th className={th}>Invoice</th><th className={th}>Vendor</th><th className={th}>Site / material</th><th className={cn(th, "text-right")}>Amount</th><th className={th}>Payment</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} onClick={() => onOpen(r.id)} className="cursor-pointer hover:bg-surface-muted">
                  <td className={td}><p className="font-medium">{r.invoice!.no}</p><p className="text-xs text-muted">{r.invoice!.date} · {r.id}</p></td>
                  <td className={td}>{r.invoice!.vendor}</td>
                  <td className={td}>{siteName(r.siteId)}<p className="text-xs text-muted">{r.issue!.qty} {r.unit} · {r.item}</p></td>
                  <td className={cn(td, "text-right tabular-nums")}>{money(r.invoice!.amount)}<p className="text-xs text-muted">GST {r.invoice!.gst}%</p></td>
                  <td className={td}>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", r.invoice!.paidOn ? "bg-success/10 text-success" : "bg-warning/10 text-warning")}>
                      {r.invoice!.paidOn ? "Paid" : "Due"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AccountantView() {
  const { requests } = useStockData();
  const [role] = useRole();
  const [tab, setTab] = useState<Tab>("approvals");
  const [open, setOpen] = useState<string | null>(null);

  const approvals = requests.filter((r) => currentStage(r) === "accountant");
  const toBill = requests.filter((r) => r.status === "issued");
  const invoiced = requests.filter((r) => r.invoice);
  const due = requests.filter((r) => r.status === "billed");

  // Site + material wise kharcha (sirf bill ho chuke)
  const cost = new Map<string, { site: string; item: string; unit: string; qty: number; amount: number }>();
  for (const r of invoiced) {
    const k = `${r.siteId}|${r.item}`;
    const c = cost.get(k) ?? { site: siteName(r.siteId), item: r.item, unit: r.unit, qty: 0, amount: 0 };
    c.qty += r.issue!.qty;
    c.amount += r.invoice!.amount;
    cost.set(k, c);
  }
  const totalCost = [...cost.values()].reduce((s, c) => s + c.amount, 0);
  const totalDue = due.reduce((s, r) => s + r.invoice!.amount, 0);

  return (
    <>
      <PageHeader title="Accountant" description="Approve stock requests, enter bills and invoices for issued stock, and track payments." />

      <Tabs value={tab} onChange={setTab} tabs={[
        { id: "approvals", label: "Pending Approvals", count: approvals.length },
        { id: "billing", label: "Billing & Invoices", count: toBill.length },
        { id: "ledger", label: "Stock Cost Ledger" },
        { id: "due", label: "Payments Due", count: due.length },
      ]} />

      {tab === "approvals" && <RequestTable rows={approvals} role={role} onOpen={setOpen} empty="No requests waiting for accountant approval." />}

      {tab === "billing" && (
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold">Issued stock waiting for bill entry</h2>
            <RequestTable rows={toBill} role={role} onOpen={setOpen} empty="Nothing waiting for billing. Bills show here after the Stock Keeper issues stock." />
          </section>
          <section>
            <h2 className="mb-2 text-sm font-semibold">Invoices</h2>
            <InvoiceTable rows={invoiced} onOpen={setOpen} empty="No invoices entered yet." />
          </section>
        </div>
      )}

      {tab === "ledger" && (
        <div className={tableWrap}>
          {cost.size === 0 ? <Empty text="Cost appears here once bills are entered." /> : (
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-left text-xs text-muted">
                <tr><th className={th}>Site</th><th className={th}>Material</th><th className={cn(th, "text-right")}>Qty billed</th><th className={cn(th, "text-right")}>Cost (incl. GST)</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...cost.values()].map((c) => (
                  <tr key={c.site + c.item}><td className={td}>{c.site}</td><td className={td}>{c.item}</td><td className={cn(td, "text-right tabular-nums")}>{c.qty} {c.unit}</td><td className={cn(td, "text-right tabular-nums")}>{money(c.amount)}</td></tr>
                ))}
              </tbody>
              <tfoot><tr className="border-t border-border font-semibold"><td className={td} colSpan={3}>Total</td><td className={cn(td, "text-right tabular-nums")}>{money(totalCost)}</td></tr></tfoot>
            </table>
          )}
        </div>
      )}

      {tab === "due" && (
        <>
          <p className="mb-3 text-sm text-muted">Total payable: <span className="font-semibold text-foreground">{money(totalDue)}</span></p>
          <InvoiceTable rows={due} onOpen={setOpen} empty="No payments due." />
        </>
      )}

      {open && <RequestDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
