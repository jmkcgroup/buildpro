"use client";

import { useEffect, useState } from "react";

// Checklist template = har process (e.g. "Parking") ki apni checklist: type + points.
// mandatory template: har site pe frequency ke hisaab se submit hona zaroori (iske bina stage close nahi).
// required point: is point ke bina checklist submit nahi hogi; fail hua to checklist reject.
export type ChecklistPoint = { id: string; text: string; photo: boolean; required: boolean };
export type ChecklistTemplate = {
  id: string;
  title: string;
  type: "Safety" | "Quality";
  workType: string; // Block / Work Types master se ("" = sab kaam)
  frequency: "Daily" | "Weekly" | "Per stage" | "One time";
  mandatory: boolean;
  points: ChecklistPoint[];
};

export const templateTypes: ChecklistTemplate["type"][] = ["Safety", "Quality"];
export const frequencies: ChecklistTemplate["frequency"][] = ["Daily", "Weekly", "Per stage", "One time"];

const p = (id: string, text: string, photo = false, required = true): ChecklistPoint => ({ id, text, photo, required });

const defaults: ChecklistTemplate[] = [
  {
    id: "safety-walk", title: "Daily Site Safety Walk", type: "Safety", workType: "", frequency: "Daily", mandatory: true,
    points: [
      p("sw1", "Workers wearing helmets & shoes", true),
      p("sw2", "Barricading at open edges", true),
      p("sw3", "First aid kit & fire extinguishers checked"),
      p("sw4", "Housekeeping done", false, false),
    ],
  },
  {
    id: "parking", title: "Parking", type: "Quality", workType: "Parking", frequency: "Per stage", mandatory: true,
    points: [
      p("pk1", "Excavation level as per drawing"),
      p("pk2", "PCC & ramp slope checked", true),
      p("pk3", "Drainage & storm water outlets"),
      p("pk4", "Line marking & bay numbering", true, false),
      p("pk5", "Lighting & fire exit signage", true),
      p("pk6", "Final sign-off"),
    ],
  },
];

const KEY = "checklist-templates";
const EVENT = "checklist-templates-saved";
const API = "/api/checklist-templates";

// Purane saved data me naye fields na ho to default bhar do
const normalize = (list: ChecklistTemplate[]): ChecklistTemplate[] =>
  list.map((t) => ({
    ...t,
    type: t.type === "Safety" ? "Safety" : "Quality",
    mandatory: t.mandatory ?? false,
    points: t.points.map(({ id, text, photo, required }) => ({ id, text, photo: !!photo, required: required ?? true })),
  }));

export function useChecklistTemplates() {
  const [items, setItems] = useState<ChecklistTemplate[]>(defaults);
  useEffect(() => {
    const load = () => {
      const raw = localStorage.getItem(KEY);
      setItems(raw ? normalize(JSON.parse(raw)) : defaults);
    };
    load();
    // Server ki saved copy sabse upar (wahi baaki dashboards ko dikhti hai)
    fetch(API).then((r) => r.json()).then((d) => {
      if (Array.isArray(d.items)) { localStorage.setItem(KEY, JSON.stringify(d.items)); load(); }
    }).catch(() => {});
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, []);

  const save = (next: ChecklistTemplate[]) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
    // Super Admin ka save sabke liye: server pe bhi
    fetch(API, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: next }) }).catch(() => {});
  };
  const reset = () => save(defaults);
  return { items, save, reset };
}
