"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboards } from "@/lib/config";
import { decidePayment, paymentApprovals } from "@/lib/accounts-actions";

// Payment approval requests of the Accountant dashboard. The saved ones come from the backend; the sample one still
// comes through the hidden /bridge page. The Superadmin can only READ them and approve / reject.
export const ACCOUNTANT_URL = dashboards.find((d) => d.title === "Accountant")!.url;
const ACCOUNTANT = new URL(ACCOUNTANT_URL).origin;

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

export const noAnswer = `No answer from the Accountant dashboard (${ACCOUNTANT}). Check that it is running.`;
const noop = () => () => {};

export function AccountsFeed({ children }: { children: React.ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [data, setData] = useState<AccountsData | null>(null);
  const [slow, setSlow] = useState(false);
  const [saved, setSaved] = useState<PayApproval[] | null>(null);
  const load = () => paymentApprovals().then((rows) => { if (rows) setSaved(rows); });
  // The frame must not be in the server's HTML: it could be ready before this page listens
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  const answers = useRef(new Map<string, (r: { ok: boolean; error?: string }) => void>());

  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, ACCOUNTANT);

  const command = async (type: string, body: object) => {
    const d = body as { id: string; action: "approve" | "reject"; remark: string; by: string };
    if (type !== "acct:decide" || !saved?.some((a) => a.id === d.id)) return bridge(type, body);
    const result = await decidePayment(d.id, d.action, d.remark, d.by);
    await load();
    return result;
  };

  const bridge = (type: string, body: object) => new Promise<{ ok: boolean; error?: string }>((resolve) => {
    const key = `${type}-${Date.now()}-${answers.current.size}`;
    const done = (r: { ok: boolean; error?: string }) => { clearTimeout(timer); answers.current.delete(key); resolve(r); };
    const timer = setTimeout(() => done({ ok: false, error: noAnswer }), 5000);
    answers.current.set(key, done);
    send({ ...body, type, key });
  });

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== ACCOUNTANT || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "acct:ready") send({ type: "acct:get" });
      if (e.data?.type === "acct:data") setData(e.data.data);
      if (e.data?.type === "acct:decided") answers.current.get(e.data.key)?.({ ok: e.data.ok === true, error: typeof e.data.error === "string" ? e.data.error : undefined });
    };
    window.addEventListener("message", onMessage);
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => { window.removeEventListener("message", onMessage); clearTimeout(timer); };
  }, []);

  // a saved request replaces the one with the same number
  const ids = new Set(saved?.map((a) => a.id));
  const merged: AccountsData | null = data || saved?.length
    ? { limit: data?.limit ?? 50000, approvals: [...(saved ?? []), ...(data?.approvals ?? []).filter((a) => !ids.has(a.id))].sort((x, y) => y.at.localeCompare(x.at)) }
    : null;

  return (
    <>
      {inBrowser && <iframe ref={frame} src={`${ACCOUNTANT}/bridge`} title="Accountant data" aria-hidden tabIndex={-1} className="hidden" />}
      <Ctx.Provider value={{ data: merged, slow, command }}>{children}</Ctx.Provider>
    </>
  );
}
