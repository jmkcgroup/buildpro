"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { fmtDT } from "@/lib/stock-flow";
import { appConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Empty, fieldClass, td, th, tableWrap } from "@/components/stock/ui";
import { noAnswer, useAccounts, type PayApproval } from "./accounts-feed";

const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const kindName: Record<PayApproval["kind"], string> = { vendor: "Material bill", plan: "New-site stock bill", contractor: "Contractor bill", payroll: "Salary", expense: "Expense", advance: "Salary advance", statutory: "Tax / PF / ESI" };

function Request({ a }: { a: PayApproval }) {
  const { command } = useAccounts();
  const [remark, setRemark] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function decide(action: "approve" | "reject") {
    if (action === "reject" && !remark.trim()) return setErr("Please write a reason to reject.");
    setBusy(true);
    const r = await command("acct:decide", { id: a.id, action, remark: remark.trim(), by: appConfig.currentUser.name });
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Could not save.");
  }

  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">{a.label} · {a.party}</p>
          <p className="text-xs text-muted">{kindName[a.kind]} · {a.siteName} · asked by {a.requestedBy} on {fmtDT(a.at)}</p>
          {a.detail && <p className="mt-1 text-sm">{a.detail}</p>}
        </div>
        <p className="text-lg font-semibold tabular-nums">{money(a.amount)}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input value={remark} onChange={(e) => { setRemark(e.target.value); setErr(""); }} placeholder="Remark (needed to reject)" className={cn(fieldClass, "max-w-xs")} />
        <button disabled={busy} onClick={() => decide("approve")} className={buttonStyles("primary")}><Check size={16} /> Approve payment</button>
        <button disabled={busy} onClick={() => decide("reject")} className={buttonStyles("outline", "text-danger")}><X size={16} /> Reject</button>
      </div>
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
    </li>
  );
}

// Superadmin: approves the payments above the limit. The Accountant pays after the approval.
export function PaymentApprovalsView() {
  const { data, slow } = useAccounts();
  const pending = data?.approvals.filter((x) => x.status === "pending") ?? [];
  const done = data?.approvals.filter((x) => x.status !== "pending") ?? [];

  return (
    <>
      <PageHeader title="Payment Approvals" description={`Payments above ${money(data?.limit ?? 50000)} that the Accountant wants to make. After you approve, the Accountant pays.`} />
      {!data ? (
        <p className={cn("rounded-xl px-3 py-2 text-sm", slow ? "bg-danger/10 text-danger" : "bg-surface-muted text-muted")}>{slow ? noAnswer : "Loading payment requests…"}</p>
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold">Waiting for you ({pending.length})</h2>
            {pending.length === 0 ? <div className={tableWrap}><Empty text="No payment is waiting for approval." /></div> : <ul className="space-y-3">{pending.map((a) => <Request key={a.id} a={a} />)}</ul>}
          </section>
          <section>
            <h2 className="mb-2 text-sm font-semibold">Decided</h2>
            <div className={tableWrap}>
              {done.length === 0 ? <Empty text="No decisions yet." /> : (
                <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
                  <thead className="bg-surface-muted text-left text-xs text-muted"><tr><th className={th}>Payment</th><th className={th}>Site</th><th className={cn(th, "text-right")}>Amount</th><th className={th}>Decision</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {done.map((x) => (
                      <tr key={x.id}>
                        <td className={td}><p className="font-medium">{x.label}</p><p className="text-xs text-muted">{kindName[x.kind]} · {x.party}</p></td>
                        <td className={td}>{x.siteName}</td>
                        <td className={cn(td, "text-right tabular-nums")}>{money(x.amount)}</td>
                        <td className={td}><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", x.status === "approved" ? "bg-success/10 text-success" : "bg-danger/10 text-danger")}>{x.status === "approved" ? "Approved" : "Rejected"}</span><p className="mt-0.5 text-xs text-muted">{x.decidedBy} · {fmtDT(x.decidedAt)}{x.remark ? ` · ${x.remark}` : ""}</p></td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
