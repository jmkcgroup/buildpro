"use client";

import { useState } from "react";
import { projects } from "@/data/projects";
import { sites } from "@/data/sites";
import { fmtDT, isLow, nowLocal } from "@/lib/stock-flow";
import { useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { siteName } from "./request-table";
import { Empty, Field, fieldClass, td, th, tableWrap } from "./ui";

// Superadmin: central inventory se naye site ko limited stock allocate karta hai.
export function AllocationView() {
  const d = useStockData();
  const [siteId, setSiteId] = useState(projects[0].id);
  const [blockId, setBlockId] = useState("");
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const itemName = item || d.central[0]?.name || "";
  const central = d.central.find((m) => m.name === itemName);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = Number(qty);
    if (!(q > 0)) return setMsg({ ok: false, text: "Enter a valid quantity." });
    if (!central || q > Number(central.qty)) return setMsg({ ok: false, text: `Central inventory has only ${central?.qty ?? 0} ${central?.unit ?? ""}.` });
    d.allocate({ siteId, blockId: blockId || undefined, item: itemName, unit: central.unit, qty: q, note: note.trim() || "Stock allocation", by: "Rajesh Mehta", at: nowLocal() });
    setMsg({ ok: true, text: `${q} ${central.unit} of ${itemName} allocated to ${siteName(siteId)}.` });
    setQty("");
    setNote("");
  }

  return (
    <>
      <PageHeader title="Stock Allocation" description="Give a site its limited stock from central inventory. Site requests beyond this limit need Superadmin approval." />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="self-start">
          <CardTitle title="Allocate stock to a site" />
          <form onSubmit={submit} className="space-y-4">
            <Field label="Site">
              <select value={siteId} onChange={(e) => { setSiteId(e.target.value); setBlockId(""); }} className={fieldClass}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Block (optional)">
              <select value={blockId} onChange={(e) => setBlockId(e.target.value)} className={fieldClass}>
                <option value="">Whole site</option>
                {sites.filter((b) => b.projectId === siteId).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Material">
              <select value={itemName} onChange={(e) => setItem(e.target.value)} className={fieldClass}>
                {d.central.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
              </select>
            </Field>
            <p className="text-xs text-muted">Available centrally: {central?.qty} {central?.unit}</p>
            <Field label={`Quantity${central ? ` (${central.unit})` : ""}`}><input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={fieldClass} /></Field>
            <Field label="Note (optional)"><input value={note} onChange={(e) => setNote(e.target.value)} className={fieldClass} /></Field>
            {msg && <p className={cn("text-xs", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>}
            <button type="submit" className={cn(buttonStyles("primary"), "w-full")}>Allocate</button>
          </form>
        </Card>

        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold">Site stock ledger</h2>
            <div className={tableWrap}>
              {d.ledger.length === 0 ? <Empty text="No stock allocated yet." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead className="bg-surface-muted text-left text-xs text-muted">
                      <tr><th className={th}>Site</th><th className={th}>Material</th><th className={cn(th, "text-right")}>Allocated</th><th className={cn(th, "text-right")}>Used</th><th className={cn(th, "text-right")}>Balance</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {d.ledger.map((r) => (
                        <tr key={r.siteId + r.item}>
                          <td className={td}>{siteName(r.siteId)}</td><td className={td}>{r.item}</td>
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
            <h2 className="mb-2 text-sm font-semibold">Allocation history</h2>
            <div className={tableWrap}>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-border">
                  {d.allocations.map((a) => (
                    <tr key={a.id}>
                      <td className={td}><p className="font-medium">{a.qty} {a.unit} · {a.item}</p><p className="text-xs text-muted">{a.note}</p></td>
                      <td className={td}>{siteName(a.siteId)}</td>
                      <td className={cn(td, "text-right text-xs text-muted")}>{a.by}<br />{fmtDT(a.at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
