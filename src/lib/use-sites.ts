"use client";

import { useSyncExternalStore } from "react";
import { mySites, type SiteRef } from "./site-actions";

const none: SiteRef[] = [];
let list = none;
const listeners = new Set<() => void>();

function subscribe(change: () => void) {
  // asked again each time a screen starts using it, so another login never sees the earlier list
  if (!listeners.size) {
    list = none;
    mySites().then((rows) => { list = rows; listeners.forEach((f) => f()); }).catch(() => {});
  }
  listeners.add(change);
  return () => { listeners.delete(change); };
}

export const useSites = () => useSyncExternalStore(subscribe, () => list, () => none);
// for plain functions; the screen that shows the name must also call useSites()
export const siteName = (slug: string) => list.find((s) => s.slug === slug)?.name ?? slug;
