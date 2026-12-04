"use client";

import { useEffect, useState } from "react";
import { BellRing, Database, Trash2 } from "lucide-react";
import { notifyCategories, type NotifyCategory } from "@/data/notifications";
import { clearLocal, localKeys, useNotifyPrefs, type LocalGroup } from "@/lib/settings";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Notifications on/off + browser me saved data ko reset karna
export function PreferencesSettings() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <NotificationCard />
      <DataCard />
    </div>
  );
}

function NotificationCard() {
  const [prefs, toggle] = useNotifyPrefs();
  return (
    <Card>
      <CardTitle title="Notifications" action={<BellRing size={16} className="text-muted" />} />
      <ul className="divide-y divide-border">
        {(Object.keys(notifyCategories) as NotifyCategory[]).map((k) => (
          <li key={k} className="flex items-center justify-between gap-3 py-2.5">
            <div>
              <p className="text-sm font-medium">{notifyCategories[k].label}</p>
              <p className="text-xs text-muted">{notifyCategories[k].hint}</p>
            </div>
            <button
              role="switch"
              aria-checked={prefs[k]}
              aria-label={notifyCategories[k].label}
              onClick={() => toggle(k)}
              className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", prefs[k] ? "bg-primary" : "bg-border")}
            >
              <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", prefs[k] ? "left-[18px]" : "left-0.5")} />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const groups: { key: LocalGroup; label: string; hint: string }[] = [
  { key: "masters", label: "Masters", hint: "Team, contractors, roles, trades, block types, stages" },
  { key: "templates", label: "Checklist templates", hint: "Role-wise checklist builder" },
  { key: "siteData", label: "Site entries", hint: "Blocks, issues etc. added on projects" },
  { key: "settings", label: "Settings", hint: "Company, profile, notification choices" },
];

function DataCard() {
  const [counts, setCounts] = useState<Record<LocalGroup, number> | null>(null);
  useEffect(() => {
    const load = () => setCounts(Object.fromEntries(groups.map((g) => [g.key, localKeys(g.key).length])) as Record<LocalGroup, number>);
    load();
  }, []);

  const reset = (keys: LocalGroup[], what: string) => {
    if (confirm(`Reset ${what} to default dummy data? This cannot be undone.`)) clearLocal(keys);
  };

  return (
    <Card>
      <CardTitle title="Data management" action={<Database size={16} className="text-muted" />} />
      <p className="mb-3 text-xs text-muted">Aapke changes abhi sirf is browser me saved hain. Reset karne par default data wapas aa jayega.</p>
      <ul className="divide-y divide-border">
        {groups.map((g) => {
          const n = counts?.[g.key] ?? 0;
          return (
            <li key={g.key} className="flex items-center justify-between gap-3 py-2.5">
              <div>
                <p className="text-sm font-medium">{g.label}</p>
                <p className="text-xs text-muted">{g.hint}</p>
              </div>
              <button
                onClick={() => reset([g.key], g.label.toLowerCase())}
                disabled={n === 0}
                className={cn(buttonStyles("outline"), "shrink-0 disabled:opacity-50")}
              >
                {n === 0 ? "Default" : "Reset"}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        onClick={() => reset(groups.map((g) => g.key), "ALL local data")}
        className={cn(buttonStyles("outline"), "mt-4 w-full border-danger text-danger")}
      >
        <Trash2 size={15} /> Reset everything
      </button>
    </Card>
  );
}
