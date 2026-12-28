"use client";

// Masters come from the backend. Central stock ("stock-inventory") belongs to the Stock Inventory
// dashboard and stays in the browser until that module is connected.
import { useEffect, useState } from "react";
import { contractors } from "@/data/contractors";
import { getMaster, saveMaster } from "@/lib/backend-actions";
import { masters, type MasterItem, type MasterKey } from "./masters-config";

export * from "./masters-config";

const EVENT = "masters-saved";
const local = (k: MasterKey) => k === "stock-inventory";
const storageKey = (k: MasterKey) => `master-${k}`;
const cache = new Map<MasterKey, MasterItem[]>();
const loading = new Map<MasterKey, Promise<void>>();
const announce = () => window.dispatchEvent(new Event(EVENT));

function load(k: MasterKey) {
  if (local(k)) {
    const raw = localStorage.getItem(storageKey(k));
    cache.set(k, raw ? JSON.parse(raw) : masters[k].defaults);
    return announce();
  }
  if (loading.has(k)) return;
  loading.set(k, getMaster(k)
    .then((list) => { cache.set(k, list as MasterItem[]); announce(); })
    .catch(() => {})
    .finally(() => loading.delete(k)));
}

async function store(k: MasterKey, next: MasterItem[]) {
  const before = cache.get(k);
  if (!before) return window.alert("The list is still loading. Try again in a moment.");
  cache.set(k, next);
  announce();
  if (local(k)) return localStorage.setItem(storageKey(k), JSON.stringify(next));
  const old = new Map(before.map((i) => [i.id, i]));
  const result = await saveMaster(
    k,
    next.filter((i) => !old.has(i.id)),
    next.filter((i) => old.has(i.id) && JSON.stringify(old.get(i.id)) !== JSON.stringify(i)),
    before.filter((i) => !next.some((n) => n.id === i.id)).map((i) => i.id),
  ).catch(() => ({ ok: false, error: "Could not reach the server." }));
  if (!result.ok) window.alert(result.error);
  load(k); // real ids from the backend
}

export function useMaster(k: MasterKey) {
  const [items, setItems] = useState<MasterItem[]>(cache.get(k) ?? []);
  useEffect(() => {
    const sync = () => setItems(cache.get(k) ?? []);
    window.addEventListener(EVENT, sync);
    load(k);
    return () => window.removeEventListener(EVENT, sync);
  }, [k]);
  return [items, (next: MasterItem[]) => void store(k, next)] as const;
}

// Contractor id -> details (old dummy data if not found in the master; "Removed" if deleted)
export function useContractorLookup() {
  const [list] = useMaster("contractors");
  return (id: string) => {
    const m = list.find((c) => c.id === id);
    if (m) return { id, name: m.name, trade: m.trade, phone: m.phone, rating: Number(m.rating) || 4 };
    return contractors.find((c) => c.id === id) ?? { id, name: "Removed contractor", trade: "—", phone: "—", rating: 0 };
  };
}
