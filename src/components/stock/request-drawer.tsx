"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import {
  approve, billRequest, canAct, currentStage, fmtDT, issueStock, money, nowLocal, payRequest, reject,
  roleLabel, stageMeta, statusMeta, type Actor, type StockRequest,
} from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { siteName } from "./request-table";
import { areaClass, Drawer, Field, fieldClass } from "./ui";

type Step = { label: string; state: "done" | "current" | "rejected" | "todo"; note?: string };

function buildSteps(r: StockRequest): Step[] {
  const steps: Step[] = [{ label: "Request raised", state: "done", note: `${r.requestedBy} · ${fmtDT(r.createdAt)}` }];
  r.flow.forEach((stage, i) => {
    const l = r.log.find((x) => x.stage === stage);
    const label = stageMeta[stage].label;
    if (l) {
      const verb = l.action === "rejected" ? "Rejected" : l.action === "escalated" ? "Escalated to Superadmin" : l.action === "issued" ? "Issued" : "Approved";
      steps.push({ label, state: l.action === "rejected" ? "rejected" : "done", note: `${verb} by ${l.by} · ${fmtDT(l.at)}${l.remark ? ` · ${l.remark}` : ""}` });
    } else steps.push({ label, state: r.status === "pending" && i === r.step ? "current" : "todo" });
  });
  if (r.status !== "rejected") {
    const b = r.log.find((x) => x.stage === "billing");
    const p = r.log.find((x) => x.stage === "payment");
    steps.push({ label: "Bill / invoice entry (Accountant)", state: b ? "done" : r.status === "issued" ? "current" : "todo", note: b && `${b.remark} · ${b.by} · ${fmtDT(b.at)}` });
    steps.push({ label: "Payment closed", state: p ? "done" : r.status === "billed" ? "current" : "todo", note: p && `${p.by} · ${fmtDT(p.at)}${p.remark ? ` · ${p.remark}` : ""}` });
  }
  return steps;
}

export function RequestDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const d = useStockData();
  const [role, user] = useRole();
  const [remark, setRemark] = useState("");
  const [err, setErr] = useState("");
  const [qty, setQty] = useState("");
  const [receiver, setReceiver] = useState("");
  const [proof, setProof] = useState("");
  const [inv, setInv] = useState({ no: "", date: nowLocal().slice(0, 10), vendor: "", rate: "", gst: "18", note: "" });
  const [payRef, setPayRef] = useState("");

  const r = d.requests.find((x) => x.id === id);
  if (!r) return null;

  const actor = (): Actor => ({ role, by: user, at: nowLocal() });
  const stage = currentStage(r);
  const balance = d.balance(r.siteId, r.item);
  const over = r.qty > balance;
  const mine = canAct(r, role);
  const steps = buildSteps(r);

  const fail = (m: string) => setErr(m);
  const done = () => { setErr(""); setRemark(""); };

  function doApprove() {
    // When Superadmin approves over-limit, the shortfall is auto-allocated from central stock to the site
    if (stage === "superadmin" && over) {
      const ok = d.allocate({ siteId: r!.siteId, item: r!.item, unit: r!.unit, qty: r!.qty - balance, note: `Auto-allocated for ${r!.id}`, by: user, at: nowLocal() });
      if (!ok) return fail("Central inventory does not have enough stock. Add stock in Masters > Stock Inventory first.");
    }
    d.saveRequest(approve(r!, actor(), remark.trim(), over));
    done();
  }
  function doReject() {
    if (!remark.trim()) return fail("Please write a reason to reject.");
    d.saveRequest(reject(r!, actor(), remark.trim()));
    done();
  }
  function doIssue() {
    const q = Number(qty || r!.qty);
    if (!(q > 0) || q > r!.qty) return fail(`Quantity must be between 1 and ${r!.qty} (approved).`);
    if (q > balance) return fail(`Site stock is only ${balance} ${r!.unit}.`);
    if (!receiver.trim() || !proof.trim()) return fail("Receiver name and signature / OTP are required.");
    d.saveRequest(issueStock(r!, actor(), { qty: q, receiver: receiver.trim(), proof: proof.trim() }));
    done();
  }
  function doBill() {
    if (!inv.no.trim() || !inv.vendor.trim() || !(Number(inv.rate) > 0)) return fail("Invoice no., vendor and rate are required.");
    const base = r!.issue!.qty * Number(inv.rate);
    d.saveRequest(billRequest(r!, actor(), { no: inv.no.trim(), date: inv.date, vendor: inv.vendor.trim(), rate: Number(inv.rate), gst: Number(inv.gst) || 0, amount: base * (1 + (Number(inv.gst) || 0) / 100), note: inv.note.trim() }));
    done();
  }
  function doPay() {
    d.saveRequest(payRequest(r!, actor(), payRef.trim() || "Paid"));
    done();
  }

  const billAmount = r.issue ? r.issue.qty * Number(inv.rate || 0) * (1 + (Number(inv.gst) || 0) / 100) : 0;

  return (
    <Drawer
      title={r.id}
      onClose={onClose}
      badges={<span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", statusMeta[r.status].badge)}>{statusMeta[r.status].label}</span>}
    >
      <div>
        <h2 className="text-lg font-semibold tabular-nums">{r.qty} {r.unit} · {r.item}</h2>
        <p className="mt-1 text-sm text-muted">{r.reason}</p>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {[
          ["Site", siteName(r.siteId)],
          ["Reason type", r.reasonType],
          ["Urgency", r.urgency],
          ["Requested by", `${r.requestedBy} (${roleLabel(r.requesterRole)})`],
          ["Site balance now", `${balance} ${r.unit}`],
          ["Limit check", over ? "Over site limit" : "Within site limit"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className={cn("font-medium", v === "Over site limit" && "text-danger")}>{v}</dd>
          </div>
        ))}
      </dl>

      {/* Approval timeline */}
      <div>
        <p className="mb-3 text-sm font-semibold">Approval trail</p>
        <ol>
          {steps.map((s, i) => (
            <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
              {i < steps.length - 1 && <span className={cn("absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5", s.state === "done" ? "bg-success" : "bg-border")} />}
              <span className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                s.state === "done" && "bg-success text-white", s.state === "rejected" && "bg-danger text-white",
                s.state === "current" && "bg-primary text-primary-foreground", s.state === "todo" && "border-2 border-dashed border-border bg-surface")}>
                {s.state === "done" && <Check size={13} strokeWidth={3} />}
                {s.state === "rejected" && <X size={13} strokeWidth={3} />}
                {s.state === "current" && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
              <div className="min-w-0">
                <p className={cn("text-sm font-medium", s.state === "todo" && "text-muted")}>{s.label}</p>
                {s.note && <p className="text-xs text-muted">{s.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {r.issue && (
        <div className="rounded-xl bg-surface-muted p-3 text-sm">
          <p className="font-medium">Issued: {r.issue.qty} {r.unit} to {r.issue.receiver}</p>
          <p className="text-xs text-muted">Signature / OTP: {r.issue.proof} · by {r.issue.by} · {fmtDT(r.issue.at)}</p>
        </div>
      )}
      {r.invoice && (
        <div className="rounded-xl bg-surface-muted p-3 text-sm">
          <p className="font-medium">Invoice {r.invoice.no} · {money(r.invoice.amount)}</p>
          <p className="text-xs text-muted">{r.invoice.vendor} · {r.invoice.date} · ₹{r.invoice.rate}/{r.unit} + {r.invoice.gst}% GST</p>
          <p className="text-xs text-muted">{r.invoice.paidOn ? `Paid ${fmtDT(r.invoice.paidOn)} · ${r.invoice.payRef}` : "Payment pending"}</p>
        </div>
      )}

      {/* Actions: shown only to the role whose turn it is */}
      {mine && stage !== "store" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Your action: {stageMeta[stage!].label}</p>
          {stage === "pm" && over && (
            <p className="text-xs text-danger">This request is over the site limit ({r.qty} asked, {balance} available). Approving will escalate it to the Superadmin.</p>
          )}
          {stage === "superadmin" && over && (
            <p className="text-xs text-muted">On approval, the shortfall of {r.qty - balance} {r.unit} will be allocated to the site from central inventory.</p>
          )}
          <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={2} placeholder="Remark (required for reject)" className={areaClass} />
          <div className="flex gap-2">
            <button onClick={doReject} className={cn(buttonStyles("outline"), "flex-1 text-danger")}>Reject</button>
            <button onClick={doApprove} className={cn(buttonStyles("primary"), "flex-1")}>
              {stage === "pm" && over ? "Escalate to Superadmin" : stage === "senior" ? "Verify & forward" : "Approve"}
            </button>
          </div>
        </div>
      )}

      {mine && stage === "store" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Issue stock · site balance {balance} {r.unit}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Quantity (max ${r.qty})`}><input type="number" value={qty} placeholder={String(r.qty)} onChange={(e) => setQty(e.target.value)} className={fieldClass} /></Field>
            <Field label="Received by"><input value={receiver} onChange={(e) => setReceiver(e.target.value)} className={fieldClass} /></Field>
          </div>
          <Field label="Receiver signature / OTP"><input value={proof} onChange={(e) => setProof(e.target.value)} className={fieldClass} /></Field>
          <button onClick={doIssue} className={cn(buttonStyles("primary"), "w-full")}>Issue stock</button>
        </div>
      )}

      {role === "accountant" && r.status === "issued" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Enter bill / invoice · {r.issue!.qty} {r.unit} issued</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Invoice no."><input value={inv.no} onChange={(e) => setInv({ ...inv, no: e.target.value })} className={fieldClass} /></Field>
            <Field label="Invoice date"><input type="date" value={inv.date} onChange={(e) => setInv({ ...inv, date: e.target.value })} className={fieldClass} /></Field>
            <Field label="Vendor"><input value={inv.vendor} onChange={(e) => setInv({ ...inv, vendor: e.target.value })} className={fieldClass} /></Field>
            <Field label={`Rate (₹ per ${r.unit})`}><input type="number" value={inv.rate} onChange={(e) => setInv({ ...inv, rate: e.target.value })} className={fieldClass} /></Field>
            <Field label="GST %"><input type="number" value={inv.gst} onChange={(e) => setInv({ ...inv, gst: e.target.value })} className={fieldClass} /></Field>
            <Field label="Total amount"><input readOnly value={money(billAmount)} className={cn(fieldClass, "bg-surface-muted")} /></Field>
          </div>
          <Field label="Note (optional)"><input value={inv.note} onChange={(e) => setInv({ ...inv, note: e.target.value })} className={fieldClass} /></Field>
          <button onClick={doBill} className={cn(buttonStyles("primary"), "w-full")}>Save bill</button>
        </div>
      )}

      {role === "accountant" && r.status === "billed" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Payment due: {money(r.invoice!.amount)}</p>
          <Field label="Payment reference (UTR / cheque no.)"><input value={payRef} onChange={(e) => setPayRef(e.target.value)} className={fieldClass} /></Field>
          <button onClick={doPay} className={cn(buttonStyles("primary"), "w-full")}>Mark as paid & close</button>
        </div>
      )}

      {!mine && r.status === "pending" && (
        <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-muted">
          Waiting for {stageMeta[stage!].short}.
        </p>
      )}
      {err && <p className="text-xs text-danger">{err}</p>}
    </Drawer>
  );
}
