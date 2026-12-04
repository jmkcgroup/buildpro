"use client";

import { useState } from "react";
import { Building2, Check, RotateCcw, UserRound } from "lucide-react";
import { defaultSettings, initialsOf, useSettings, type AppSettings } from "@/lib/settings";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputCls = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

// Company + My Profile form. Save karte hi sidebar/header me naya naam dikhta hai.
export function ProfileSettings() {
  const [saved, save] = useSettings();
  return <Form key={JSON.stringify(saved)} saved={saved} save={save} />;
}

function Form({ saved, save }: { saved: AppSettings; save: (s: AppSettings) => void }) {
  const [v, setV] = useState(saved);
  const [done, setDone] = useState(false);
  const set = (k: keyof AppSettings) => (e: React.ChangeEvent<HTMLInputElement>) => { setV({ ...v, [k]: e.target.value }); setDone(false); };

  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const missing = !v.companyName.trim() || !v.shortName.trim() || !v.userName.trim();

  function submit() {
    save(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()])) as AppSettings);
    setDone(true);
  }

  function reset() {
    if (confirm("Reset company and profile details to default?")) save(defaultSettings);
  }

  const field = (k: keyof AppSettings, label: string, type = "text") => (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <input type={type} value={v[k]} onChange={set(k)} className={inputCls} />
    </label>
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle title="Company" action={<Building2 size={16} className="text-muted" />} />
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
              {initialsOf(v.shortName)}
            </span>
            <p className="text-xs text-muted">Logo uses the short name&apos;s initials.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("companyName", "Company name")}
            {field("shortName", "Short name (sidebar)")}
          </div>
        </Card>

        <Card>
          <CardTitle title="My Profile" action={<UserRound size={16} className="text-muted" />} />
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
              {initialsOf(v.userName)}
            </span>
            <div>
              <p className="text-sm font-medium">{v.userName || "—"}</p>
              <p className="text-xs text-muted">{v.userRole}</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("userName", "Full name")}
            {field("userRole", "Designation")}
            {field("email", "Email", "email")}
            {field("phone", "Phone", "tel")}
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-end gap-2">
        {done && !dirty && <span className="mr-auto flex items-center gap-1.5 text-sm text-success"><Check size={16} /> Saved</span>}
        <button onClick={reset} className={buttonStyles("outline")}><RotateCcw size={15} /> Reset</button>
        <button onClick={() => setV(saved)} disabled={!dirty} className={cn(buttonStyles("outline"), "disabled:opacity-50")}>Discard</button>
        <button onClick={submit} disabled={!dirty || missing} className={cn(buttonStyles("primary"), "disabled:opacity-50")}>Save changes</button>
      </div>
    </div>
  );
}
