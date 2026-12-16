"use client";

import { useState } from "react";
import { ClipboardCheck, Truck } from "lucide-react";
import type { GatePass } from "@/data/gate-pass";
import { nowLocal } from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { GatePhoto, gateTime, materialText, noAnswer, useGateFeed, type GateEntry } from "@/components/gate/gate-feed";
import { Empty, Field, fieldClass, Modal, tableWrap } from "./ui";

// Vehicles that the gatekeeper let in with material: the Store Keeper counts and makes one GRN per vehicle.
// The same file is in the Super Admin and the Project Manager dashboard.

const plain = (s?: string) => (s ?? "").replace(/[^a-z0-9]/gi, "").toUpperCase();
// Not the in time: the gatekeeper can correct that later
const gateKey = (e: GateEntry) => [e.id, plain(e.vehicleNo), plain(e.challan)].join("|");
export const sameDelivery = (e: GateEntry, p: GatePass) => !!p.vehicleNo && plain(e.vehicleNo) === plain(p.vehicleNo) && plain(e.challan) === plain(p.challan);

export function useGateVehicles() {
  const { data } = useGateFeed();
  const { movements } = useStockData();
  const all = (data?.entries ?? []).filter((e) => e.kind === "vehicle" && (e.status === "inside" || e.status === "out") && !!e.materials?.length);
  return { all, toCount: all.filter((e) => !movements.some((m) => m.gateKey === gateKey(e))) };
}

const sameUnit = (a: string, b: string) => a.trim().toLowerCase().replace(/s$/, "") === b.trim().toLowerCase().replace(/s$/, "");

function GrnForm({ vehicle: v, siteId, onClose }: { vehicle: GateEntry; siteId: string; onClose: () => void }) {
  const d = useStockData();
  const [, user] = useRole();
  const materials = v.materials ?? [];
  // Stock name for what is written on the challan; a material that is not in the stock list keeps its own name
  const [items, setItems] = useState(() => materials.map((m) => {
    const name = m.item.trim().toLowerCase();
    return (d.central.find((c) => c.name.toLowerCase() === name) ?? d.central.find((c) => c.name.toLowerCase().startsWith(name)))?.name ?? m.item;
  }));
  const [counted, setCounted] = useState(() => materials.map(() => ""));
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const rows = materials.map((m, i) => {
    const unit = d.central.find((c) => c.name === items[i])?.unit ?? m.unit;
    const diff = counted[i] !== "" && (!m.unit || sameUnit(unit, m.unit)) ? Math.round((Number(counted[i]) - Number(m.qty)) * 1000) / 1000 : 0;
    return { m, unit, diff, diffText: diff ? `${Math.abs(diff)} ${unit} ${diff < 0 ? "short" : "extra"}` : "" };
  });
  const mismatch = rows.some((r) => r.diff);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (counted.some((c) => c === "" || !(Number(c) >= 0))) return setError("Enter the counted quantity of every material (0 if it did not come).");
    if (mismatch && !note.trim()) return setError("The count does not match the challan. Write a note about it.");
    const at = nowLocal();
    d.addMovements(rows.map(({ m, unit, diffText }, i) => ({
      type: "grn", siteId, item: items[i], unit, qty: Number(counted[i]), dir: 1, by: user, at, gateKey: gateKey(v),
      ref: [v.id, v.vehicleNo, v.challan].filter(Boolean).join(" / "),
      note: [v.detail, `challan ${[m.qty, m.unit].filter(Boolean).join(" ")}`, diffText, note.trim()].filter(Boolean).join(" · "),
    })));
    onClose();
  }

  return (
    <Modal title={`GRN: ${v.vehicleNo}`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">{[v.detail, v.challan && `Challan ${v.challan}`, `in ${gateTime(v.inAt)}`].filter(Boolean).join(" · ")}</p>
        {rows.map(({ m, unit, diff, diffText }, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border p-3">
            <p className="text-sm font-medium">Challan says: {materialText([m])}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Stock material">
                <select value={items[i]} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} className={fieldClass}>
                  {!d.central.some((c) => c.name === m.item) && <option value={m.item}>{m.item} (not in the stock list)</option>}
                  {d.central.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </Field>
              <Field label={`Counted quantity${unit ? ` (${unit})` : ""}`}><input type="number" min={0} step="any" value={counted[i]} onChange={(e) => setCounted(counted.map((x, j) => (j === i ? e.target.value : x)))} className={fieldClass} /></Field>
            </div>
            {diffText && <p className={cn("text-xs font-medium", diff < 0 ? "text-danger" : "text-warning")}>{diffText}</p>}
          </div>
        ))}
        <Field label={mismatch ? "Note (required)" : "Note (optional)"}><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Damaged, short, wrong material…" className={fieldClass} /></Field>
        {(v.challanPhoto || v.vehiclePhoto) && <div className="grid gap-3 sm:grid-cols-2"><GatePhoto id={v.challanPhoto} label="Challan" /><GatePhoto id={v.vehiclePhoto} label="Vehicle" /></div>}
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles("outline")}>Cancel</button>
          <button type="submit" className={buttonStyles("primary")}>Save GRN</button>
        </div>
      </form>
    </Modal>
  );
}

export function GateVehicles({ vehicles }: { vehicles: GateEntry[] }) {
  const { data, slow } = useGateFeed();
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = vehicles.find((v) => v.id === openId);

  return (
    <section className="mb-4">
      <h2 className="mb-2 text-sm font-semibold">Vehicles to count{data && ` (${vehicles.length})`}</h2>
      {vehicles.length === 0 && <div className={tableWrap}><Empty text={data ? "No vehicle is waiting for a GRN." : slow ? noAnswer : "Loading gate data…"} /></div>}
      <div className="grid gap-3 lg:grid-cols-2">
        {vehicles.map((v) => (
          <div key={v.id} className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Truck size={18} /></span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-medium">{v.vehicleNo}
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", v.status === "inside" ? "bg-success/10 text-success" : "bg-warning/10 text-warning")}>{v.status === "inside" ? "Inside" : "Left, not counted"}</span>
              </p>
              <p>{materialText(v.materials)}</p>
              <p className="text-xs text-muted">{[v.detail, v.challan && `Challan ${v.challan}`, `in ${gateTime(v.inAt)}`].filter(Boolean).join(" · ")}</p>
            </div>
            <button type="button" onClick={() => setOpenId(v.id)} className={buttonStyles("primary", "shrink-0")}><ClipboardCheck size={16} /> Count</button>
          </div>
        ))}
      </div>
      {opened && data && <GrnForm key={opened.id} vehicle={opened} siteId={data.siteId} onClose={() => setOpenId(null)} />}
    </section>
  );
}
