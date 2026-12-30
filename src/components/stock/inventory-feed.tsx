"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { dashboards } from "@/lib/config";
import { savedStock, stockCommand } from "@/lib/inventory-actions";

// Stock data, from the backend only.
export const INVENTORY_URL = dashboards.find((d) => d.title === "Stock Inventory")!.url;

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

export const noAnswer = "Could not load the stock records. Check the connection.";

export function InventoryFeed({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<InventoryData | null>(null);
  const [slow, setSlow] = useState(false);
  const load = () => savedStock().then((rows) => { if (rows) setData(rows as unknown as InventoryData); }).catch(() => {});

  const command = async (type: string, body: object) => {
    const result = await stockCommand(type, body as Record<string, unknown>);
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
