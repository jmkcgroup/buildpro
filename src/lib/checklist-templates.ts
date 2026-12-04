"use client";

import { useEffect, useState } from "react";

// Checklist template = title (e.g. "Parking") + points. Har point ek role ka kaam hai,
// to us role ke user ko sirf apne points dikhenge.
// mandatory template: har site pe frequency ke hisaab se submit hona zaroori (iske bina stage close nahi).
// required point: is point ke bina checklist submit nahi hogi; fail hua to checklist reject.
export type ChecklistPoint = { id: string; text: string; role: string; photo: boolean; required: boolean };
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

const p = (id: string, text: string, role: string, photo = false, required = true): ChecklistPoint => ({ id, text, role, photo, required });

const defaults: ChecklistTemplate[] = [
  {
    id: "safety-walk", title: "Daily Site Safety Walk", type: "Safety", workType: "", frequency: "Daily", mandatory: true,
    points: [
      p("sw1", "Workers wearing helmets & shoes", "Safety Officer", true),
      p("sw2", "Barricading at open edges", "Project Supervisor", true),
      p("sw3", "First aid kit & fire extinguishers checked", "Safety Officer"),
      p("sw4", "Housekeeping done", "Project Supervisor", false, false),
    ],
  },
  {
    id: "parking", title: "Parking", type: "Quality", workType: "Parking", frequency: "Per stage", mandatory: true,
    points: [
      p("pk1", "Excavation level as per drawing", "Surveyor"),
      p("pk2", "PCC & ramp slope checked", "Project Engineer", true),
      p("pk3", "Drainage & storm water outlets", "Project Engineer"),
      p("pk4", "Line marking & bay numbering", "Project Supervisor", true, false),
      p("pk5", "Lighting & fire exit signage", "Safety Officer", true),
      p("pk6", "Final sign-off", "Project Manager"),
    ],
  },
];

const KEY = "checklist-templates";
const EVENT = "checklist-templates-saved";

// Purane saved data me naye fields na ho to default bhar do
const normalize = (list: ChecklistTemplate[]): ChecklistTemplate[] =>
  list.map((t) => ({
    ...t,
    type: t.type === "Safety" ? "Safety" : "Quality",
    mandatory: t.mandatory ?? false,
    points: t.points.map((pt) => ({ ...pt, required: pt.required ?? true })),
  }));

export function useChecklistTemplates() {
  const [items, setItems] = useState<ChecklistTemplate[]>(defaults);
  useEffect(() => {
    const load = () => {
      const raw = localStorage.getItem(KEY);
      setItems(raw ? normalize(JSON.parse(raw)) : defaults);
    };
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, []);

  const save = (next: ChecklistTemplate[]) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  };
  const reset = () => save(defaults);
  return { items, save, reset };
}
