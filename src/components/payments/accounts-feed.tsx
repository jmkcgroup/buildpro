"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { dashboards } from "@/lib/config";
import { decidePayment, paymentApprovals } from "@/lib/accounts-actions";

// Payment approval requests of the Accountant dashboard, from the backend. The Superadmin can only READ them and approve / reject.
export const ACCOUNTANT_URL = dashboards.find((d) => d.title === "Accountant")!.url;

export type PayApproval = {
  id: string; kind: "vendor" | "plan" | "contractor" | "payroll" | "expense" | "advance" | "statutory"; refId: string; label: string; party: string;
  siteId: string; siteName: string; amount: number; detail?: string; requestedBy: string; at: string;
  status: "pending" | "approved" | "rejected"; decidedBy?: string; decidedAt?: string; remark?: string;
};
export type AccountsData = { limit: number; approvals: PayApproval[] };

type Value = { data: AccountsData | null; slow: boolean; command: (type: string, body: object) => Promise<{ ok: boolean; error?: string }> };
const Ctx = createContext<Value | null>(null);

export function useAccounts() {
  const v = useContext(Ctx);
  if (!v) throw new Error("AccountsFeed missing");
  return v;
}

export const noAnswer = "Could not load the payment requests. Check the connection.";

export function AccountsFeed({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AccountsData | null>(null);
  const [slow, setSlow] = useState(false);
  const load = () => paymentApprovals().then((rows) => { if (rows) setData({ limit: 50000, approvals: rows }); }).catch(() => {});

  const command = async (type: string, body: object) => {
    const d = body as { id: string; action: "approve" | "reject"; remark: string; by: string };
    if (type !== "acct:decide") return { ok: false, error: "Unknown command." };
    const result = await decidePayment(d.id, d.action, d.remark, d.by);
    await load();
    return result;
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    const wait = setTimeout(() => setSlow(true), 10000);
    return () => { clearInterval(timer); clearTimeout(wait); };
  }, []);

  return <Ctx.Provider value={{ data, slow, command }}>{children}</Ctx.Provider>;
}
