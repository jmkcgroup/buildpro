"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { GatePass } from "@/data/gate-pass";
import { projects } from "@/data/projects";
import { fmtDT, isLow, movementMeta, nowLocal, currentStage, type Movement, type MovementType } from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { GateVehicles, sameDelivery, useGateVehicles } from "./gate-vehicles";
import { RequestDrawer } from "./request-drawer";
import { RequestTable, siteName } from "./request-table";
import { Empty, Field, fieldClass, Modal, Tabs, td, th, tableWrap } from "./ui";

type Tab = "queue" | "stock" | "grn" | "returns" | "adjust";

// Entry for GRN / Return / Damaged / Adjustment
function MoveForm({ types, defaults, onClose }: {
  types: MovementType[];
  defaults?: { siteId?: string; item?: string; qty?: string; ref?: string; note?: string };
  onClose: () => void;
}) {
  const d = useStockData();
  const [, user] = useRole();
  const [type, setType] = useState<MovementType>(types[0]);
  const [dir, setDir] = useState<1 | -1>(1);
  const [siteId, setSiteId] = useState(defaults?.siteId ?? projects[0].id);
  const [item, setItem] = useState(defaults?.item ?? "");
  const [qty, setQty] = useState(defaults?.qty ?? "");
  const [ref, setRef] = useState(defaults?.ref ?? "");
  const [note, setNote] = useState(defaults?.note ?? "");
  const [err, setErr] = useState("");

  const itemName = item || d.central[0]?.name || "";
  const unit = d.central.find((m) => m.name === itemName)?.unit ?? "";
  const needsNote = type === "adjustment" || type === "damaged";
  const sign = type === "grn" || type === "return" ? 1 : type === "damaged" ? -1 : dir;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!(Number(qty) > 0)) return setErr("Enter a valid quantity.");
    if (needsNote && !note.trim()) return setErr("Reason is required.");
    if (sign < 0 && Number(qty) > d.balance(siteId, itemName)) return setErr("Quantity is more than current site stock.");
    d.addMovements([{ type, siteId, item: itemName, unit, qty: Number(qty), dir: sign as 1 | -1, ref: ref.trim(), note: note.trim(), by: user, at: nowLocal() }]);
    onClose();
  }

  return (
    <Modal title="Stock entry" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {types.length > 1 && (
          <Field label="Entry type">
            <select value={type} onChange={(e) => setType(e.target.value as MovementType)} className={fieldClass}>
              {types.map((t) => <option key={t} value={t}>{movementMeta[t]}</option>)}
            </select>
          </Field>
        )}
        <Field label="Site">
          <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={fieldClass}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Material">
            <select value={itemName} onChange={(e) => setItem(e.target.value)} className={fieldClass}>
              {d.central.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
          </Field>
          <Field label={`Quantity${unit ? ` (${unit})` : ""}`}><input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={fieldClass} /></Field>
        </div>
        {type === "adjustment" && (
          <Field label="Direction">
            <select value={dir} onChange={(e) => setDir(Number(e.target.value) as 1 | -1)} className={fieldClass}>
              <option value={1}>Add to stock (found extra)</option><option value={-1}>Reduce stock (found short)</option>
            </select>
          </Field>
        )}
        {type === "grn" && (
          <Field label="Challan / vendor / gate pass ref"><input value={ref} onChange={(e) => setRef(e.target.value)} className={fieldClass} /></Field>
        )}
        <Field label={needsNote ? "Reason (required)" : "Note (optional)"}><input value={note} onChange={(e) => setNote(e.target.value)} className={fieldClass} /></Field>
        {err && <p className="text-xs text-danger">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles("outline")}>Cancel</button>
          <button type="submit" className={buttonStyles("primary")}>Save entry</button>
        </div>
      </form>
    </Modal>
  );
}

function MovementList({ rows, empty }: { rows: Movement[]; empty: string }) {
  return (
    <div className={tableWrap}>
      {rows.length === 0 ? <Empty text={empty} /> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr><th className={th}>When</th><th className={th}>Type</th><th className={th}>Site</th><th className={th}>Material</th><th className={th}>Ref / note</th><th className={th}>By</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((m) => (
                <tr key={m.id}>
                  <td className={td}>{fmtDT(m.at)}</td>
                  <td className={td}>{movementMeta[m.type]}</td>
                  <td className={td}>{siteName(m.siteId)}</td>
                  <td className={cn(td, "tabular-nums")}>{m.dir > 0 ? "+" : "−"}{m.qty} {m.unit} · {m.item}</td>
                  <td className={cn(td, "text-muted")}>{[m.ref, m.note].filter(Boolean).join(" · ") || "—"}</td>
                  <td className={td}>{m.by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function grnFormFor(g: GatePass, itemNames: string[]) {
  const m = g.materials[0];
  const match = itemNames.find((n) => n.toLowerCase().startsWith((m?.item ?? "").toLowerCase()));
  return { types: ["grn" as MovementType], defaults: { siteId: g.siteId, item: match, qty: m?.qty, ref: `${g.id}${g.challan ? ` / ${g.challan}` : ""}`, note: g.company } };
}

export function StockKeeperView({ initialTab, gateId }: { initialTab?: string; gateId?: string }) {
  const d = useStockData();
  const gate = useGateVehicles();
  const [role] = useRole();
  const [tab, setTab] = useState<Tab>((initialTab as Tab) || "queue");
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<{ types: MovementType[]; defaults?: Parameters<typeof MoveForm>[0]["defaults"] } | null>(null);
  const handled = useRef(false);
  const grnFromGate = (g: GatePass) => grnFormFor(g, d.central.map((c) => c.name));

  // If arrived from a Gate Pass (?gate=GP-xxxx), the GRN form opens pre-filled
  useEffect(() => {
    const g = gateId ? d.passes.find((p) => p.id === gateId) : undefined;
    if (g && !handled.current) {
      handled.current = true;
      setForm(grnFormFor(g, d.central.map((c) => c.name)));
    }
  }, [gateId, d.passes, d.central]);

  const queue = d.requests.filter((r) => ["store", "dispatch"].includes(currentStage(r) ?? ""));
  const incoming = d.passes.filter((p) => p.kind === "material" && p.status !== "rejected" && !gate.all.some((e) => sameDelivery(e, p)));

  return (
    <>
      <PageHeader title="Store Keeper" description="Check requests, send approved material, track site stock and log goods received, returns and damages." />

      <Tabs value={tab} onChange={setTab} tabs={[
        { id: "queue", label: "My Queue", count: queue.length },
        { id: "stock", label: "Site Stock" },
        { id: "grn", label: "Goods Received", count: gate.toCount.length },
        { id: "returns", label: "Returns / Damaged" },
        { id: "adjust", label: "Adjustments" },
      ]} />

      {tab === "queue" && <RequestTable rows={queue} role={role} onOpen={setOpen} empty="No requests waiting for stock check or dispatch." />}

      {tab === "stock" && (
        <div className={tableWrap}>
          {d.ledger.length === 0 ? <Empty text="No stock allocated to any site yet." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-surface-muted text-left text-xs text-muted">
                  <tr><th className={th}>Site</th><th className={th}>Material</th><th className={cn(th, "text-right")}>Allocated</th><th className={cn(th, "text-right")}>Received</th><th className={cn(th, "text-right")}>Issued</th><th className={cn(th, "text-right")}>Adjusted</th><th className={cn(th, "text-right")}>Balance</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {d.ledger.map((r) => (
                    <tr key={r.siteId + r.item}>
                      <td className={td}>{siteName(r.siteId)}</td><td className={td}>{r.item}</td>
                      <td className={cn(td, "text-right tabular-nums")}>{r.allocated}</td><td className={cn(td, "text-right tabular-nums")}>{r.received}</td>
                      <td className={cn(td, "text-right tabular-nums")}>{r.issued}</td><td className={cn(td, "text-right tabular-nums")}>{r.adjusted}</td>
                      <td className={cn(td, "text-right tabular-nums font-semibold", isLow(r) && "text-danger")}>
                        {r.balance} {r.unit}{isLow(r) && <p className="text-[11px] font-medium">Low stock</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "grn" && (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-muted">Vehicles with material come here from the gate by themselves. Count the material, then save the GRN.</p>
            <button onClick={() => setForm({ types: ["grn"] })} className={buttonStyles("primary")}><Plus size={16} /> Log goods received</button>
          </div>
          <GateVehicles vehicles={gate.toCount} />
          {incoming.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {incoming.map((p) => (
                <button key={p.id} onClick={() => setForm(grnFromGate(p))} className="rounded-lg border border-border bg-surface px-3 py-2 text-left text-xs hover:bg-surface-muted">
                  <span className="font-medium">{p.id} · {p.vehicleNo ?? p.company}</span>
                  <span className="block text-muted">{p.materials.map((m) => `${m.qty} ${m.unit} ${m.item}`).join(", ") || "No material listed"} → create GRN</span>
                </button>
              ))}
            </div>
          )}
          <MovementList rows={d.movements.filter((m) => m.type === "grn")} empty="No goods received entries yet." />
        </>
      )}

      {tab === "returns" && (
        <>
          <div className="mb-3 flex justify-end"><button onClick={() => setForm({ types: ["return", "damaged"] })} className={buttonStyles("primary")}><Plus size={16} /> Log return / damaged</button></div>
          <MovementList rows={d.movements.filter((m) => m.type === "return" || m.type === "damaged")} empty="No returns or damaged entries yet." />
        </>
      )}

      {tab === "adjust" && (
        <>
          <div className="mb-3 flex justify-end"><button onClick={() => setForm({ types: ["adjustment"] })} className={buttonStyles("primary")}><Plus size={16} /> Stock adjustment</button></div>
          <MovementList rows={d.movements.filter((m) => m.type === "adjustment")} empty="No adjustments yet. Use this when a physical count does not match the system." />
        </>
      )}

      {open && <RequestDrawer id={open} onClose={() => setOpen(null)} />}
      {form && <MoveForm types={form.types} defaults={form.defaults} onClose={() => setForm(null)} />}
    </>
  );
}
