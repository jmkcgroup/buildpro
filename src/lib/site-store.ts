"use client";

import { useEffect, useState } from "react";

// Site pe naya add kiya data browser (localStorage) me rakhte hain.
// Kahin se bhi save ho (header popup ya tab), khula tab turant update ho jata hai.
export type SiteKind = "blocks" | "team" | "contractors" | "issues" | "checklist" | "workforce";

const EVENT = "site-saved";
const storageKey = (kind: SiteKind, projectId: string) => `site-${kind}-${projectId}`;

function read<T>(kind: SiteKind, projectId: string): T[] {
  return JSON.parse(localStorage.getItem(storageKey(kind, projectId)) ?? "[]");
}

export function saveSiteItem<T>(kind: SiteKind, projectId: string, item: T) {
  localStorage.setItem(storageKey(kind, projectId), JSON.stringify([...read<T>(kind, projectId), item]));
  window.dispatchEvent(new Event(EVENT));
}

// Dummy data + saved items, saved items list ke upar
export function useSiteItems<T extends { id: string }>(kind: SiteKind, projectId: string, base: T[]) {
  const [saved, setSaved] = useState<T[]>([]);
  useEffect(() => {
    const load = () => setSaved(read<T>(kind, projectId));
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [kind, projectId]);
  return [...saved.slice().reverse(), ...base.filter((b) => !saved.some((s) => s.id === b.id))];
}
