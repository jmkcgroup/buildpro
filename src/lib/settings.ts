"use client";

import { useEffect, useState } from "react";
import { appConfig } from "./config";
import { notifyCategories, type NotifyCategory } from "@/data/notifications";

// Company + profile details changed from the Settings page (saved in localStorage)
export type AppSettings = {
  companyName: string;
  shortName: string;
  userName: string;
  userRole: string;
  email: string;
  phone: string;
};

export const defaultSettings: AppSettings = {
  companyName: appConfig.companyName,
  shortName: appConfig.shortName,
  userName: appConfig.currentUser.name,
  userRole: appConfig.currentUser.role,
  email: "",
  phone: "",
};

const KEY = "app-settings";
const EVENT = "settings-saved";

export const initialsOf = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  useEffect(() => {
    const load = () => setSettings({ ...defaultSettings, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") });
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, []);

  const save = (next: AppSettings) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  };
  return [settings, save] as const;
}

// Notification preferences: notifications of a disabled category do not show in the header bell
export type NotifyPrefs = Record<NotifyCategory, boolean>;
const PREFS_KEY = "notify-prefs";
const PREFS_EVENT = "notify-prefs-saved";
const allOn = Object.fromEntries(Object.keys(notifyCategories).map((k) => [k, true])) as NotifyPrefs;

export function useNotifyPrefs() {
  const [prefs, setPrefs] = useState<NotifyPrefs>(allOn);
  useEffect(() => {
    const load = () => setPrefs({ ...allOn, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") });
    load();
    window.addEventListener(PREFS_EVENT, load);
    return () => window.removeEventListener(PREFS_EVENT, load);
  }, []);

  const toggle = (k: NotifyCategory) => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, [k]: !prefs[k] }));
    window.dispatchEvent(new Event(PREFS_EVENT));
  };
  return [prefs, toggle] as const;
}

// Data management: all browser (localStorage) keys of this app, except theme
const LOCAL_PREFIXES = { masters: ["master-"], templates: ["checklist-templates"], siteData: ["site-"], settings: [KEY, PREFS_KEY] };
export type LocalGroup = keyof typeof LOCAL_PREFIXES;

export const localKeys = (g: LocalGroup) =>
  Object.keys(localStorage).filter((k) => LOCAL_PREFIXES[g].some((p) => k.startsWith(p)));

export function clearLocal(groups: LocalGroup[]) {
  groups.flatMap(localKeys).forEach((k) => localStorage.removeItem(k));
  location.reload();
}
