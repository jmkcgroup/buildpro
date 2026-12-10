"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import {
  approve, billRequest, canAct, currentStage, dispatchStock, fmtDT, money, nowLocal, payRequest, receiveStock, reject,
  roleLabel, stageMeta, statusMeta, type Actor, type StockRequest,
} from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { siteName } from "./request-table";
import { areaClass, Drawer, Field, fieldClass } from "./ui";

type Step = { label: string; state: "done" | "current" | "rejected" | "todo"; note?: string };

const verbs: Record<string, string> = { approved: "Approved", checked: "Checked & sent to Superadmin", billed: "Billed", dispatched: "Sent", received: "Received", rejected: "Rejected" };

function buildSteps(r: StockRequest): Step[] {
  const steps: Step[] = [{ label: "Request raised", state: "done", note: `${r.requestedBy} · ${fmtDT(r.createdAt)}` }];
  r.flow.forEach((stage, i) => {
    const l = r.log.find((x) => x.stage === stage);
    const label = stageMeta[stage].label;
    if (l) steps.push({ label, state: l.action === "rejected" ? "rejected" : "done", note: `${verbs[l.action]} by ${l.by} · ${fmtDT(l.at)}${l.remark ? ` · ${l.remark}` : ""}` });
    else steps.push({ label, state: r.status !== "rejected" && i === r.step ? "current" : "todo" });
  });
  const p = r.log.find((x) => x.stage === "payment");
  if (r.invoice) steps.push({ label: "Payment", state: p ? "done" : "todo", note: p && `${p.by} · ${fmtDT(p.at)}${p.remark ? ` · ${p.remark}` : ""}` });
  return steps;
}

export function RequestDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const d = useStockData();
  const [role, user] = useRole();
  const [remark, setRemark] = useState("");
  const [err, setErr] = useState("");
  const [receiver, setReceiver] = useState("");
  const [proof, setProof] = useState("");
  const [inv, setInv] = useState({ no: "", date: nowLocal().slice(0, 10), vendor: "", rate: "", gst: "18", note: "" });
  const [payRef, setPayRef] = useState("");

  const r = d.requests.find((x) => x.id === id);
  if (!r) return null;

  const actor = (): Actor => ({ role, by: user, at: nowLocal() });
  const stage = currentStage(r);
  const balance = d.balance(r.siteId, r.item);
  const short = r.qty > balance;
  const mine = canAct(r, role);
  const steps = buildSteps(r);

  const fail = (m: string) => setErr(m);
  const done = () => { setErr(""); setRemark(""); };

  function doApprove() {
    d.saveRequest({ ...approve(r!, actor(), remark.trim()), ...(stage === "store" && { overLimit: short }) });
    done();
  }
  function doReject() {
    if (!remark.trim()) return fail("Please write a reason to reject.");
    d.saveRequest(reject(r!, actor(), remark.trim()));
    done();
  }
  function doDispatch() {
    if (!receiver.trim() || !proof.trim()) return fail("Receiver name and challan / vehicle no. are required.");
    d.saveRequest(dispatchStock(r!, actor(), { receiver: receiver.trim(), proof: proof.trim() }));
    done();
  }
  function doReceive() {
    d.saveRequest(receiveStock(r!, actor()));
    done();
  }
  function doBill() {
    if (!inv.no.trim() || !inv.vendor.trim() || !(Number(inv.rate) > 0)) return fail("Invoice no., vendor and rate are required.");
    d.saveRequest(billRequest(r!, actor(), { no: inv.no.trim(), date: inv.date, vendor: inv.vendor.trim(), rate: Number(inv.rate), gst: Number(inv.gst) || 0, amount: r!.qty * Number(inv.rate) * (1 + (Number(inv.gst) || 0) / 100), note: inv.note.trim() }));
    done();
  }
  function doPay() {
    d.saveRequest(payRequest(r!, actor(), payRef.trim() || "Paid"));
    done();
  }

  const billAmount = r.qty * Number(inv.rate || 0) * (1 + (Number(inv.gst) || 0) / 100);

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
          ["Stock check", short ? "Not enough at site" : "Available at site"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className={cn("font-medium", v === "Not enough at site" && "text-danger")}>{v}</dd>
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
          <p className="font-medium">Sent: {r.issue.qty} {r.unit} to {r.issue.receiver}</p>
          <p className="text-xs text-muted">Challan / vehicle: {r.issue.proof} · by {r.issue.by} · {fmtDT(r.issue.at)}</p>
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
      {mine && (stage === "pm" || stage === "store" || stage === "superadmin") && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Your action: {stageMeta[stage].label}</p>
          {stage === "store" && (
            <p className={cn("text-xs", short ? "text-danger" : "text-muted")}>Site balance is {balance} {r.unit}, requested {r.qty} {r.unit}.</p>
          )}
          <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={2} placeholder="Remark (required for reject)" className={areaClass} />
          <div className="flex gap-2">
            <button onClick={doReject} className={cn(buttonStyles("outline"), "flex-1 text-danger")}>Reject</button>
            <button onClick={doApprove} className={cn(buttonStyles("primary"), "flex-1")}>
              {stage === "pm" ? "Send to Store Keeper" : stage === "store" ? "Send to Superadmin" : "Approve"}
            </button>
          </div>
        </div>
      )}

      {mine && stage === "dispatch" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Send material · {r.qty} {r.unit}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Receiver name"><input value={receiver} onChange={(e) => setReceiver(e.target.value)} className={fieldClass} /></Field>
            <Field label="Challan / vehicle no."><input value={proof} onChange={(e) => setProof(e.target.value)} className={fieldClass} /></Field>
          </div>
          <button onClick={doDispatch} className={cn(buttonStyles("primary"), "w-full")}>Mark material sent</button>
        </div>
      )}

      {mine && stage === "receive" && (
        <button onClick={doReceive} className={cn(buttonStyles("primary"), "w-full")}>Confirm material received</button>
      )}

      {mine && stage === "accountant" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Enter bill / invoice · {r.qty} {r.unit}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Invoice no."><input value={inv.no} onChange={(e) => setInv({ ...inv, no: e.target.value })} className={fieldClass} /></Field>
            <Field label="Invoice date"><input type="date" value={inv.date} onChange={(e) => setInv({ ...inv, date: e.target.value })} className={fieldClass} /></Field>
            <Field label="Vendor"><input value={inv.vendor} onChange={(e) => setInv({ ...inv, vendor: e.target.value })} className={fieldClass} /></Field>
            <Field label={`Rate (₹ per ${r.unit})`}><input type="number" value={inv.rate} onChange={(e) => setInv({ ...inv, rate: e.target.value })} className={fieldClass} /></Field>
            <Field label="GST %"><input type="number" value={inv.gst} onChange={(e) => setInv({ ...inv, gst: e.target.value })} className={fieldClass} /></Field>
            <Field label="Total amount"><input readOnly value={money(billAmount)} className={cn(fieldClass, "bg-surface-muted")} /></Field>
          </div>
          <Field label="Note (optional)"><input value={inv.note} onChange={(e) => setInv({ ...inv, note: e.target.value })} className={fieldClass} /></Field>
          <button onClick={doBill} className={cn(buttonStyles("primary"), "w-full")}>Save bill & send to Store Keeper</button>
        </div>
      )}

      {role === "accountant" && r.invoice && !r.invoice.paidOn && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft p-4">
          <p className="text-sm font-semibold">Payment due: {money(r.invoice!.amount)}</p>
          <Field label="Payment reference (UTR / cheque no.)"><input value={payRef} onChange={(e) => setPayRef(e.target.value)} className={fieldClass} /></Field>
          <button onClick={doPay} className={cn(buttonStyles("primary"), "w-full")}>Mark as paid & close</button>
        </div>
      )}

      {!mine && stage && (
        <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-muted">
          Waiting for {stageMeta[stage].short}.
        </p>
      )}
      {err && <p className="text-xs text-danger">{err}</p>}
    </Drawer>
  );
}
