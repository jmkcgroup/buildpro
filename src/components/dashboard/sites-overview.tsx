"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { healthMeta } from "@/lib/health";
import { cn } from "@/lib/utils";
import type { Health, SiteSummary } from "@/types";
import { Card, CardTitle } from "@/components/ui/card";
import Link from "next/link";

const SitesMap = dynamic(() => import("./sites-map"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-muted" />,
});

type Filter = "all" | Health;
const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "on-track", label: "On Track" },
  { key: "at-risk", label: "At Risk" },
  { key: "delayed", label: "Delayed" },
];

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2);
}

export function SitesOverview({ sites: activeSites }: { sites: SiteSummary[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sites = useMemo(
    () => (filter === "all" ? activeSites : activeSites.filter((s) => s.health === filter)),
    [filter, activeSites],
  );

  function changeFilter(f: Filter) {
    setFilter(f);
    setSelectedId(null);
  }

  return (
    <Card className="p-0">
      <div className="px-5 pt-5">
        <CardTitle
          title="Sites"
          action={
            <Link href="/sites" className="text-xs font-medium text-primary hover:underline">
              View all sites
            </Link>
          }
        />
      </div>

      <div className="grid lg:grid-cols-5">
        {/* Map */}
        <div className="isolate h-72 overflow-hidden border-y border-border lg:col-span-3 lg:h-[420px] lg:rounded-bl-2xl lg:border-b-0 lg:border-r">
          <SitesMap sites={sites} selectedId={selectedId} onSelect={setSelectedId} />
        </div>

        {/* List */}
        <div className="flex flex-col lg:col-span-2 lg:h-[420px] lg:border-t lg:border-border">
          <div className="flex flex-wrap gap-1.5 border-b border-border p-3">
            {filters.map((f) => {
              const count = f.key === "all" ? activeSites.length : activeSites.filter((s) => s.health === f.key).length;
              return (
                <button
                  key={f.key}
                  onClick={() => changeFilter(f.key)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    filter === f.key ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground",
                  )}
                >
                  {f.label} <span className="opacity-70">{count}</span>
                </button>
              );
            })}
          </div>

          <ul className="max-h-80 flex-1 overflow-y-auto p-2 lg:max-h-none">
            {sites.map((site) => {
              const meta = healthMeta[site.health];
              const selected = site.id === selectedId;
              return (
                <li key={site.id}>
                  <button
                    onClick={() => setSelectedId(selected ? null : site.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors",
                      selected ? "bg-primary-soft" : "hover:bg-surface-muted",
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-xs font-semibold">
                      {initials(site.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{site.name}</span>
                        <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium", meta.badge)}>
                          {meta.label}
                        </span>
                      </span>
                      <span className="block truncate text-xs text-muted">{site.area} · {site.stage}</span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                          <span className="block h-full rounded-full" style={{ width: `${site.progress}%`, background: meta.color }} />
                        </span>
                        <span className="w-8 text-right text-xs font-semibold">{site.progress}%</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Card>
  );
}
