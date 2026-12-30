"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { appConfig } from "./config";
import { useMaster } from "./masters";
import { gatePasses as seedGatePasses, type GatePass } from "@/data/gate-pass";
import { seedAllocations, seedMovements, seedRequests } from "@/data/stock";
import { buildLedger, roles, type Role, type Allocation, type Movement, type StockRequest } from "./stock-flow";

// Saved in the browser (localStorage). "site-" prefix: cleared via Settings > Data management.
const EVENT = "stock-saved";
// a new number that another device cannot also make
const uid = () => `${Date.now().toString(36).slice(-6)}${Math.random().toString(36).slice(2, 4)}`.toUpperCase();

export function useStore<T extends { id: string }>(key: string, seed: T[]) {
  const [items, setItems] = useState<T[]>(seed);
  useEffect(() => {
    const load = () => {
      const raw = localStorage.getItem(key);
      setItems(raw ? JSON.parse(raw) : seed);
    };
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [key, seed]);

  const save = (next: T[]) => {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  };
  return [items, save] as const;
}

// The role is the dashboard's own role, except on the Store Keeper / Accountant pages
// (they have no separate dashboard yet).
export function useRole() {
  const path = usePathname();
  const role: Role = path.startsWith("/stock-keeper") ? "stock-keeper" : path.startsWith("/accountant") ? "accountant" : appConfig.defaultRole;
  return [role, roles.find((r) => r.id === role)!.user] as const;
}

export function useStockData() {
  const [requests, setRequests] = useStore<StockRequest>("site-stock-requests-v2", seedRequests);
  const [allocations, setAllocations] = useStore<Allocation>("site-stock-alloc", seedAllocations);
  const [movements, setMovements] = useStore<Movement>("site-stock-moves", seedMovements);
  const [passes, setPasses] = useStore<GatePass>("site-gate-passes", seedGatePasses);
  const [central, saveCentral] = useMaster("stock-inventory");

  const ledger = buildLedger(allocations, movements, requests);
  const balance = (siteId: string, item: string) => ledger.find((r) => r.siteId === siteId && r.item === item)?.balance ?? 0;

  // Give stock to a site from central inventory. Returns false if there is not enough.
  const allocate = (a: { siteId: string; blockId?: string; item: string; unit: string; qty: number; note: string; by: string; at: string }) => {
    const c = central.find((m) => m.name === a.item);
    if (!c || Number(c.qty) < a.qty) return false;
    saveCentral(central.map((m) => (m.id === c.id ? { ...m, qty: String(Number(m.qty) - a.qty) } : m)));
    setAllocations([{ id: `AL-${uid()}`, ...a }, ...allocations]);
    return true;
  };

  return {
    requests, allocations, movements, passes, central, ledger, balance, allocate,
    saveRequest: (r: StockRequest) => setRequests(requests.some((x) => x.id === r.id) ? requests.map((x) => (x.id === r.id ? r : x)) : [r, ...requests]),
    nextRequestId: () => `SR-${uid()}`,
    addMovements: (list: Omit<Movement, "id">[]) => setMovements([...list.map((m, i) => ({ id: `MV-${uid()}`, ...m })).reverse(), ...movements]),
    savePass: (p: GatePass) => setPasses(passes.some((x) => x.id === p.id) ? passes.map((x) => (x.id === p.id ? p : x)) : [p, ...passes]),
    nextPassId: () => `GP-${uid()}`,
  };
}
