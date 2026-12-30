"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboards } from "@/lib/config";
import { savedStock, stockCommand } from "@/lib/inventory-actions";

// Stock data. Saved records come from the backend; the sample ones of the Stock Inventory dashboard still come
// through its hidden /bridge page. A saved record replaces the sample one with the same number.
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

// a saved record replaces the bridged one with the same key
function merge(saved: InventoryData, bridged: InventoryData): InventoryData {
  const join = <T,>(a: T[] = [], b: T[] = [], key: (x: T) => string, hidden = new Set<string>()) => {
    const known = new Set(a.map(key));
    return [...a, ...b.filter((x) => !known.has(key(x)) && !hidden.has(key(x)))];
  };
  const byId = (x: { id: string }) => x.id;
  const savedIds = new Set(saved.requests.map(byId)); // a saved request that no longer waits must not wait here either
  return {
    ...bridged, ...saved,
    central: join(saved.central, bridged.central, (x) => x.name),
    // the bridged ledger already counts the saved records of the same browser
    ledger: join(bridged.ledger, saved.ledger, (x) => `${x.siteId}|${x.item}`),
    plans: join(saved.plans, bridged.plans, byId),
    approvals: join(saved.approvals, bridged.approvals, byId, savedIds),
    allocations: join(saved.allocations, bridged.allocations, byId),
    siteRequests: join(saved.siteRequests, bridged.siteRequests, (x) => String(x.id)),
    requests: join(saved.requests, bridged.requests, byId),
  };
}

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
  const [saved, setSaved] = useState<InventoryData | null>(null);
  const load = () => savedStock().then((rows) => { if (rows) setSaved(rows as unknown as InventoryData); }).catch(() => {});
  // The frame must not be in the server's HTML: it could be ready before this page listens
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  const answers = useRef(new Map<string, (r: { ok: boolean; error?: string }) => void>());

  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, INVENTORY);

  // what is in the backend is changed there; only a sample record is changed through the bridge
  const command = async (type: string, body: object) => {
    const id = (body as { id?: string }).id;
    if (type === "stock:decide" && !saved?.requests.some((r) => r.id === id)) return bridge(type, body);
    const result = await stockCommand(type, body as Record<string, unknown>);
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
      <Ctx.Provider value={{ data: saved && data ? merge(saved, data) : saved ?? data, slow, command }}>{children}</Ctx.Provider>
    </>
  );
}
