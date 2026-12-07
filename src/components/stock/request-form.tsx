"use client";

import { useState } from "react";
import { projects } from "@/data/projects";
import { sites } from "@/data/sites";
import { newRequestFlow, nowLocal, reasonTypes, type StockRequest } from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { buttonStyles } from "@/components/ui/button";
import { areaClass, Field, fieldClass, Modal } from "./ui";

// Naya stock request: junior / senior / contractor / PM banata hai.
export function RequestForm({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const d = useStockData();
  const [role, user] = useRole();
  const [siteId, setSiteId] = useState(projects[0].id);
  const [blockId, setBlockId] = useState("");
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [reasonType, setReasonType] = useState(reasonTypes[0]);
  const [urgency, setUrgency] = useState<StockRequest["urgency"]>("Normal");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");

  const itemName = item || d.central[0]?.name || "";
  const unit = d.central.find((m) => m.name === itemName)?.unit ?? "";
  const bal = d.balance(siteId, itemName);
  const over = Number(qty) > bal;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!(Number(qty) > 0)) return setErr("Enter a valid quantity.");
    if (!reason.trim()) return setErr("Reason is required.");
    const id = d.nextRequestId();
    const at = nowLocal();
    d.saveRequest({
      id, siteId, blockId: blockId || undefined, item: itemName, unit, qty: Number(qty), reasonType, reason: reason.trim(), urgency,
      requestedBy: user, requesterRole: role, createdAt: at,
      flow: newRequestFlow(role), step: 0, status: "pending",
      log: [{ stage: "request", action: "requested", by: user, role, at, remark: reason.trim() }],
    });
    onCreated(id);
  }

  return (
    <Modal title="New stock request" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Site">
          <select value={siteId} onChange={(e) => { setSiteId(e.target.value); setBlockId(""); }} className={fieldClass}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Block (optional)">
          <select value={blockId} onChange={(e) => setBlockId(e.target.value)} className={fieldClass}>
            <option value="">Whole site</option>
            {sites.filter((s) => s.projectId === siteId).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Material">
            <select value={itemName} onChange={(e) => setItem(e.target.value)} className={fieldClass}>
              {d.central.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
          </Field>
          <Field label={`Quantity${unit ? ` (${unit})` : ""}`}>
            <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={fieldClass} />
          </Field>
        </div>
        <p className={over ? "text-xs text-danger" : "text-xs text-muted"}>
          Site balance: {bal} {unit}{over && " — request is over the site limit and will need Superadmin approval."}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Reason type">
            <select value={reasonType} onChange={(e) => setReasonType(e.target.value)} className={fieldClass}>
              {reasonTypes.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Urgency">
            <select value={urgency} onChange={(e) => setUrgency(e.target.value as StockRequest["urgency"])} className={fieldClass}>
              <option>Normal</option><option>High</option><option>Critical</option>
            </select>
          </Field>
        </div>
        <Field label="Details (what went wrong / why needed)">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className={areaClass} />
        </Field>
        {err && <p className="text-xs text-danger">{err}</p>}
        <p className="text-xs text-muted">Requested as <span className="font-medium text-foreground">{user}</span>. It will go to {role === "junior" ? "Senior Engineer, then " : ""}Accountant, then Project Manager.</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles("outline")}>Cancel</button>
          <button type="submit" className={buttonStyles("primary")}>Submit request</button>
        </div>
      </form>
    </Modal>
  );
}
