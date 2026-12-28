"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboards } from "@/lib/config";

// Payment approval requests from the Accountant dashboard, through its hidden /bridge page (frontend only, so both
// dashboards must be open in the same browser). The Superadmin can only READ them and approve / reject.
// When the backend exists, replace this file with an API call.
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
  // The frame must not be in the server's HTML: it could be ready before this page listens
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  const answers = useRef(new Map<string, (r: { ok: boolean; error?: string }) => void>());

  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, ACCOUNTANT);

  const command = (type: string, body: object) => new Promise<{ ok: boolean; error?: string }>((resolve) => {
    const key = `${type}-${Date.now()}-${answers.current.size}`;
    const done = (r: { ok: boolean; error?: string }) => { clearTimeout(timer); answers.current.delete(key); resolve(r); };
    const timer = setTimeout(() => done({ ok: false, error: noAnswer }), 5000);
    answers.current.set(key, done);
    send({ ...body, type, key });
  });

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

  return (
    <>
      {inBrowser && <iframe ref={frame} src={`${ACCOUNTANT}/bridge`} title="Accountant data" aria-hidden tabIndex={-1} className="hidden" />}
      <Ctx.Provider value={{ data, slow, command }}>{children}</Ctx.Provider>
    </>
  );
}
