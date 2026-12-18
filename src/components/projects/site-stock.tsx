"use client";

import { useMemo } from "react";
import { Boxes, IndianRupee, PackageCheck, PackagePlus, Repeat2 } from "lucide-react";
import type { Project } from "@/types";
import { fmtDT, isLow, money, statusMeta, type Allocation, type LedgerRow, type StockRequest } from "@/lib/stock-flow";
import { InventoryFeed, noAnswer, useInventory } from "@/components/stock/inventory-feed";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { Empty, td, th, tableWrap } from "@/components/stock/ui";
import { useSiteBlocks } from "./block-zones";

// Issued stock is split into 3 parts: replacement / extra / normal use
type Kind = "replaced" | "extra" | "normal";
const kindOf = (r: StockRequest): Kind =>
  r.reasonType === "Replacement" || r.reasonType === "Fault / rework" ? "replaced"
    : r.reasonType === "Extra work" || r.reasonType === "Shortage" || r.overLimit ? "extra" : "normal";

const num = "text-right tabular-nums";

// Site Stock tab: how much was allocated, how much to each block, how much used / replaced / extra, reasons and budget.
// The numbers come from the Stock Inventory dashboard (view only).
export function SiteStock({ project }: { project: Project }) {
  return <InventoryFeed><SiteStockLive project={project} /></InventoryFeed>;
}

function SiteStockLive({ project }: { project: Project }) {
  const { data, slow } = useInventory();
  if (!data) return <p role="status" className="rounded-xl border border-border bg-surface px-4 py-10 text-center text-sm text-muted">{slow ? noAnswer : "Loading stock data…"}</p>;
  return <SiteStockView project={project} requests={data.siteRequests as unknown as StockRequest[]} allocations={data.allocations as Allocation[]} ledgerAll={data.ledger as unknown as LedgerRow[]} />;
}

function SiteStockView({ project, requests, allocations, ledgerAll }: { project: Project; requests: StockRequest[]; allocations: Allocation[]; ledgerAll: LedgerRow[] }) {
  const blocks = useSiteBlocks(project);
  const blockName = (id?: string) => (id ? blocks.find((b) => b.id === id)?.name ?? id : "Whole site (no block)");

  const reqs = useMemo(() => requests.filter((r) => r.siteId === project.id), [requests, project.id]);
  const allocs = allocations.filter((a) => a.siteId === project.id);
  const ledger = ledgerAll.filter((r) => r.siteId === project.id);

  const issued = reqs.filter((r) => r.issue);
  const qtyOf = (r: StockRequest) => r.issue?.qty ?? 0;
  const sum = (rows: StockRequest[], k?: Kind) => rows.filter((r) => !k || kindOf(r) === k).reduce((n, r) => n + qtyOf(r), 0);

  const budget = project.budgetCr * 1e7;
  const spent = reqs.reduce((n, r) => n + (r.invoice?.amount ?? 0), 0);
  const paid = reqs.reduce((n, r) => n + (r.invoice?.paidOn ? r.invoice.amount : 0), 0);
  const extraCost = reqs.filter((r) => kindOf(r) !== "normal").reduce((n, r) => n + (r.invoice?.amount ?? 0), 0);
  const pct = budget ? (spent / budget) * 100 : 0;

  // Block-wise: allocation + issued (normal / replaced / extra)
  const blockIds = [...new Set([...allocs.map((a) => a.blockId ?? ""), ...reqs.map((r) => r.blockId ?? "")])];
  const byBlock = blockIds.map((id) => {
    const a = allocs.filter((x) => (x.blockId ?? "") === id).reduce((n, x) => n + x.qty, 0);
    const rows = issued.filter((r) => (r.blockId ?? "") === id);
    return { id, allocated: a, normal: sum(rows, "normal"), replaced: sum(rows, "replaced"), extra: sum(rows, "extra"), pending: reqs.filter((r) => (r.blockId ?? "") === id && r.status === "pending").length };
  });

  const tiles = [
    { label: "Allocated to site", value: ledger.reduce((n, r) => n + r.allocated + r.received, 0), sub: `${allocs.length} allocation${allocs.length === 1 ? "" : "s"}`, icon: Boxes, tone: "bg-info/10 text-info" },
    { label: "Used (issued)", value: sum(issued), sub: `${sum(issued, "normal")} normal use`, icon: PackageCheck, tone: "bg-success/10 text-success" },
    { label: "Replaced / rework", value: sum(issued, "replaced"), sub: "faults & replacements", icon: Repeat2, tone: "bg-warning/10 text-warning" },
    { label: "Extra taken", value: sum(issued, "extra"), sub: "beyond plan / limit", icon: PackagePlus, tone: "bg-danger/10 text-danger" },
  ];

  return (
    <div className="space-y-5">
      <p className="text-xs text-muted">Quantities are summed across materials (mixed units); see the material table for exact units.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}><t.icon size={16} /></span>
            <p className="mt-3 text-2xl font-semibold">{t.value}</p>
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-0.5 text-[11px] text-muted">{t.sub}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardTitle title="Stock budget" action={<IndianRupee size={16} className="text-muted" />} />
        <div className="grid gap-4 sm:grid-cols-4">
          <Stat label="Project budget" value={`₹${project.budgetCr} Cr`} />
          <Stat label="Stock billed" value={money(spent)} sub={`${pct.toFixed(2)}% of budget`} />
          <Stat label="Paid" value={money(paid)} sub={`${money(spent - paid)} due`} />
          <Stat label="Cost of replace / extra" value={money(extraCost)} sub={spent ? `${Math.round((extraCost / spent) * 100)}% of stock cost` : "—"} />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
      </Card>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Block-wise stock</h2>
        <div className={tableWrap}>
          {byBlock.length === 0 ? <Empty text="No stock allocated or requested for this site yet." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-surface-muted text-left text-xs text-muted">
                  <tr><th className={th}>Block</th><th className={cn(th, "text-right")}>Allocated</th><th className={cn(th, "text-right")}>Used</th><th className={cn(th, "text-right")}>Replaced</th><th className={cn(th, "text-right")}>Extra</th><th className={cn(th, "text-right")}>Pending req.</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {byBlock.map((b) => (
                    <tr key={b.id}>
                      <td className={cn(td, "font-medium")}>{blockName(b.id)}</td>
                      <td className={cn(td, num)}>{b.allocated}</td><td className={cn(td, num)}>{b.normal}</td>
                      <td className={cn(td, num)}>{b.replaced}</td><td className={cn(td, num)}>{b.extra}</td><td className={cn(td, num)}>{b.pending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Material-wise balance</h2>
        <div className={tableWrap}>
          {ledger.length === 0 ? <Empty text="No stock ledger yet." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="bg-surface-muted text-left text-xs text-muted">
                  <tr><th className={th}>Material</th><th className={cn(th, "text-right")}>Allocated + received</th><th className={cn(th, "text-right")}>Used</th><th className={cn(th, "text-right")}>Balance</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ledger.map((r) => (
                    <tr key={r.item}>
                      <td className={td}>{r.item}</td>
                      <td className={cn(td, num)}>{r.allocated + r.received} {r.unit}</td>
                      <td className={cn(td, num)}>{r.issued} {r.unit}</td>
                      <td className={cn(td, num, "font-semibold", isLow(r) && "text-danger")}>{r.balance} {r.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Requests &amp; reasons</h2>
        <div className={tableWrap}>
          {reqs.length === 0 ? <Empty text="No stock requests for this site." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-surface-muted text-left text-xs text-muted">
                  <tr><th className={th}>Request</th><th className={th}>Block</th><th className={th}>Reason</th><th className={cn(th, "text-right")}>Qty</th><th className={cn(th, "text-right")}>Cost</th><th className={th}>Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reqs.map((r) => (
                    <tr key={r.id}>
                      <td className={td}><p className="font-medium">{r.item}</p><p className="text-xs text-muted">{r.id} · {r.requestedBy} · {fmtDT(r.createdAt)}</p></td>
                      <td className={td}>{blockName(r.blockId)}</td>
                      <td className={td}><p>{r.reasonType}{r.overLimit && <span className="ml-1.5 rounded-full bg-danger/10 px-1.5 text-[11px] font-semibold text-danger">Over limit</span>}</p><p className="text-xs text-muted">{r.reason}</p></td>
                      <td className={cn(td, num)}>{r.issue ? `${r.issue.qty}` : `${r.qty} req.`} {r.unit}</td>
                      <td className={cn(td, num)}>{r.invoice ? money(r.invoice.amount) : "—"}</td>
                      <td className={td}><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", statusMeta[r.status].badge)}>{statusMeta[r.status].label}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
      {sub && <p className="text-[11px] text-muted">{sub}</p>}
    </div>
  );
}
