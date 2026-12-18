"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboards } from "@/lib/config";

// Stock data from the Stock Inventory dashboard, through its hidden /bridge page (frontend only, so both
// dashboards must be open in the same browser). The Superadmin can only READ it, and send two things back:
// a stock plan for a new site, and approve / reject for a request waiting for the Superadmin.
// When the backend exists, replace this file with an API call.
export const INVENTORY_URL = dashboards.find((d) => d.title === "Stock Inventory")!.url;
const INVENTORY = new URL(INVENTORY_URL).origin;

export type CentralItem = { id: string; name: string; unit: string; qty: number; minQty: number };
export type PlanStatus = "check" | "bill" | "dispatch" | "done" | "rejected";
export type PlanView = {
  id: string; siteId: string; siteName: string; requestedBy: string; at: string; note?: string; stage: PlanStatus;
  items: { item: string; unit: string; qty: number; give: number }[]; invoice?: { no: string; amount: number; paidOn?: string };
};
export type InventoryData = {
  central: CentralItem[];
  ledger: { siteId: string; siteName: string; item: string; unit: string; allocated: number; received: number; issued: number; adjusted: number; balance: number }[];
  plans: PlanView[];
  approvals: { id: string; siteName: string; item: string; unit: string; qty: number; reason: string; urgency: string; requestedBy: string; createdAt: string; siteBalance: number }[];
  allocations: { id: string; siteId: string; blockId?: string; item: string; unit: string; qty: number; note: string; by: string; at: string }[];
  siteRequests: Record<string, unknown>[];
  requests: { id: string; siteName: string; item: string; unit: string; qty: number; requestedBy: string; status: string; waiting: string; stage: string }[];
};

type Value = { data: InventoryData | null; slow: boolean; command: (type: string, body: object) => Promise<{ ok: boolean; error?: string }> };
const Ctx = createContext<Value | null>(null);

export function useInventory() {
  const v = useContext(Ctx);
  if (!v) throw new Error("InventoryFeed missing");
  return v;
}

export const noAnswer = `No answer from the Stock Inventory dashboard (${INVENTORY}). Check that it is running.`;
const noop = () => () => {};

export function InventoryFeed({ children }: { children: React.ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [data, setData] = useState<InventoryData | null>(null);
  const [slow, setSlow] = useState(false);
  // The frame must not be in the server's HTML: it could be ready before this page listens
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  const answers = useRef(new Map<string, (r: { ok: boolean; error?: string }) => void>());

  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, INVENTORY);

  const command = (type: string, body: object) => new Promise<{ ok: boolean; error?: string }>((resolve) => {
    const key = `${type}-${Date.now()}-${answers.current.size}`;
    const done = (r: { ok: boolean; error?: string }) => { clearTimeout(timer); answers.current.delete(key); resolve(r); };
    const timer = setTimeout(() => done({ ok: false, error: noAnswer }), 5000);
    answers.current.set(key, done);
    send({ ...body, type, key });
  });

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== INVENTORY || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "stock:ready") send({ type: "stock:get" });
      if (e.data?.type === "stock:data") setData(e.data.data);
      if (e.data?.type === "stock:decided") answers.current.get(e.data.key)?.({ ok: e.data.ok === true, error: typeof e.data.error === "string" ? e.data.error : undefined });
    };
    window.addEventListener("message", onMessage);
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => { window.removeEventListener("message", onMessage); clearTimeout(timer); };
  }, []);

  return (
    <>
      {inBrowser && <iframe ref={frame} src={`${INVENTORY}/bridge`} title="Stock Inventory data" aria-hidden tabIndex={-1} className="hidden" />}
      <Ctx.Provider value={{ data, slow, command }}>{children}</Ctx.Provider>
    </>
  );
}
