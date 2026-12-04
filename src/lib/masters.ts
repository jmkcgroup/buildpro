"use client";

import { useEffect, useState } from "react";
import { contractors } from "@/data/contractors";
import { masters, type MasterItem, type MasterKey } from "./masters-config";

export * from "./masters-config";

const EVENT = "masters-saved";
const storageKey = (k: MasterKey) => `master-${k}`;
const read = (k: MasterKey): MasterItem[] => {
  const raw = localStorage.getItem(storageKey(k));
  return raw ? JSON.parse(raw) : masters[k].defaults;
};

export function useMaster(k: MasterKey) {
  const [items, setItems] = useState<MasterItem[]>(masters[k].defaults);
  useEffect(() => {
    const load = () => setItems(read(k));
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [k]);

  const save = (next: MasterItem[]) => {
    localStorage.setItem(storageKey(k), JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  };
  return [items, save] as const;
}

// Contractor id -> details (master me na mile to purana dummy data; hata diya ho to "Removed")
export function useContractorLookup() {
  const [list] = useMaster("contractors");
  return (id: string) => {
    const m = list.find((c) => c.id === id);
    if (m) return { id, name: m.name, trade: m.trade, phone: m.phone, rating: Number(m.rating) || 4 };
    return contractors.find((c) => c.id === id) ?? { id, name: "Removed contractor", trade: "—", phone: "—", rating: 0 };
  };
}
