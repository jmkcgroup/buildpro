"use client";

import { useEffect, useState } from "react";

// Newly added data on a site is kept in the browser (localStorage).
// Saved from anywhere (header popup or tab), the open tab updates immediately.
// zones = floor ranges of the block (each zone has its own contractor + project manager)
export type SiteKind = "blocks" | "zones" | "team" | "contractors" | "issues" | "checklist" | "workforce" | "details";

const EVENT = "site-saved";
const storageKey = (kind: SiteKind, projectId: string) => `site-${kind}-${projectId}`;

function read<T>(kind: SiteKind, projectId: string): T[] {
  return JSON.parse(localStorage.getItem(storageKey(kind, projectId)) ?? "[]");
}

export function saveSiteItem<T>(kind: SiteKind, projectId: string, item: T) {
  localStorage.setItem(storageKey(kind, projectId), JSON.stringify([...read<T>(kind, projectId), item]));
  window.dispatchEvent(new Event(EVENT));
}

// Same id replaces (a dummy item gets overridden too), otherwise add
export function updateSiteItem<T extends { id: string }>(kind: SiteKind, projectId: string, item: T) {
  const list = read<T>(kind, projectId);
  const next = list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
  localStorage.setItem(storageKey(kind, projectId), JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

// Delete: so that dummy items are hidden too, a "deleted" mark is saved with the id
export function removeSiteItem(kind: SiteKind, projectId: string, id: string) {
  updateSiteItem(kind, projectId, { id, deleted: true });
}

// Dummy data + saved items, with saved items at the top of the list
const merge = <T extends { id: string }>(saved: T[], base: T[]) =>
  [...saved.slice().reverse(), ...base.filter((b) => !saved.some((s) => s.id === b.id))].filter(
    (x) => !(x as { deleted?: boolean }).deleted,
  );

export function useSiteItems<T extends { id: string }>(kind: SiteKind, projectId: string, base: T[]) {
  const [saved, setSaved] = useState<T[]>([]);
  useEffect(() => {
    const load = () => setSaved(read<T>(kind, projectId));
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [kind, projectId]);
  return merge(saved, base);
}

// Data of all sites together (e.g. Contractors page): call readSiteItems only after tick > 0
export function useSiteTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    bump();
    window.addEventListener(EVENT, bump);
    return () => window.removeEventListener(EVENT, bump);
  }, []);
  return tick;
}
export const readSiteItems = <T extends { id: string }>(kind: SiteKind, projectId: string, base: T[]) => merge(read<T>(kind, projectId), base);

// Header Edit button: when on, edit / delete show across the whole site
const MODE_KEY = "site-edit-mode";
export function setEditMode(on: boolean) {
  if (on) sessionStorage.setItem(MODE_KEY, "1");
  else sessionStorage.removeItem(MODE_KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useEditMode() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const load = () => setOn(sessionStorage.getItem(MODE_KEY) === "1");
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, []);
  return on;
}
