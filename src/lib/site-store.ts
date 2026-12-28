"use client";

import { useEffect, useState } from "react";
import { getSiteItems, removeSiteRow, saveSiteRow, type Row, type ServerKind } from "@/lib/backend-actions";

// Data added on a site. Blocks, floor zones, team, contractors, issues, checklists and workers are in the backend.
// Saved from anywhere (header popup or tab), the open tab updates immediately.
// zones = floor ranges of the block (each zone has its own contractor + project manager)
export type SiteKind = "blocks" | "zones" | "team" | "contractors" | "issues" | "checklist" | "workforce" | "details";

const EVENT = "site-saved";
const announce = () => window.dispatchEvent(new Event(EVENT));
const storageKey = (kind: SiteKind, projectId: string) => `site-${kind}-${projectId}`;
const onServer = (kind: SiteKind): kind is ServerKind => ["blocks", "zones", "team", "contractors", "issues", "checklist", "workforce"].includes(kind);

const cache = new Map<string, Row[]>();
const loading = new Set<string>();

function load(kind: ServerKind, projectId: string) {
  const key = storageKey(kind, projectId);
  if (loading.has(key)) return;
  loading.add(key);
  getSiteItems(kind, projectId)
    .then((list) => { cache.set(key, list); announce(); })
    .catch(() => {})
    .finally(() => loading.delete(key));
}

async function change(kind: ServerKind, projectId: string, run: () => Promise<{ ok: boolean; error?: string }>) {
  const result = await run().catch(() => ({ ok: false, error: "Could not reach the server." }));
  if (!result.ok) window.alert(result.error);
  load(kind, projectId);
}

function read<T>(kind: SiteKind, projectId: string): T[] {
  return JSON.parse(localStorage.getItem(storageKey(kind, projectId)) ?? "[]");
}

function keep<T>(kind: SiteKind, projectId: string, list: T[]) {
  localStorage.setItem(storageKey(kind, projectId), JSON.stringify(list));
  announce();
}

export function saveSiteItem<T>(kind: SiteKind, projectId: string, item: T) {
  if (onServer(kind)) return void change(kind, projectId, () => saveSiteRow(kind, projectId, item as Row));
  keep(kind, projectId, [...read<T>(kind, projectId), item]);
}

// Same id replaces (a dummy item gets overridden too), otherwise add
export function updateSiteItem<T extends { id: string }>(kind: SiteKind, projectId: string, item: T) {
  if (onServer(kind)) return void change(kind, projectId, () => saveSiteRow(kind, projectId, item as Row));
  const list = read<T>(kind, projectId);
  keep(kind, projectId, list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);
}

// Delete: for browser data, a "deleted" mark is saved so that dummy items are hidden too
export function removeSiteItem(kind: SiteKind, projectId: string, id: string) {
  if (onServer(kind)) return void change(kind, projectId, () => removeSiteRow(kind, projectId, id));
  updateSiteItem(kind, projectId, { id, deleted: true });
}

// Dummy data + saved items, with saved items at the top of the list
const merge = <T extends { id: string }>(saved: T[], base: T[]) =>
  [...saved.slice().reverse(), ...base.filter((b) => !saved.some((s) => s.id === b.id))].filter(
    (x) => !(x as { deleted?: boolean }).deleted,
  );

// Backend kinds return only what the backend has; "details" is the project itself
function current<T extends { id: string }>(kind: SiteKind, projectId: string, base: T[]): T[] {
  if (kind === "details") return base;
  if (onServer(kind)) return (cache.get(storageKey(kind, projectId)) ?? []) as unknown as T[];
  return merge(read<T>(kind, projectId), base);
}

export function useSiteItems<T extends { id: string }>(kind: SiteKind, projectId: string, base: T[]) {
  const [, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener(EVENT, bump);
    setMounted(true); // eslint-disable-line react-hooks/set-state-in-effect -- browser data exists only after mount
    if (onServer(kind)) load(kind, projectId);
    return () => window.removeEventListener(EVENT, bump);
  }, [kind, projectId]);
  if (!mounted) return onServer(kind) ? [] : base;
  return current(kind, projectId, base);
}

// true once the backend list has arrived
export function useSiteLoaded(kind: ServerKind, projectId: string) {
  useSiteTick();
  return cache.has(storageKey(kind, projectId));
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

export function readSiteItems<T extends { id: string }>(kind: SiteKind, projectId: string, base: T[]) {
  if (onServer(kind) && !cache.has(storageKey(kind, projectId))) load(kind, projectId);
  return current(kind, projectId, base);
}

// Header Edit button: when on, edit / delete show across the whole site
const MODE_KEY = "site-edit-mode";
export function setEditMode(on: boolean) {
  if (on) sessionStorage.setItem(MODE_KEY, "1");
  else sessionStorage.removeItem(MODE_KEY);
  announce();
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
