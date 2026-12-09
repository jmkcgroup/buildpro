"use client";

import { useMemo, useState } from "react";
import { AlertCircle, FileText, HardHat, Layers, Search, SearchX, Star, Users } from "lucide-react";
import { useAllZones } from "@/components/projects/block-zones";
import type { Contract, ContractorSummary } from "@/types";
import { contractStatusMeta } from "@/lib/health";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { initials } from "@/components/projects/project-card";
import { ContractorDrawer } from "./contractor-drawer";
import { ContractsTable } from "./contracts-table";

const selectClass =
  "h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

type Props = { contractors: ContractorSummary[]; contracts: Contract[]; projectNames: Record<string, string> };

export function ContractorsBrowser({ contractors, contracts, projectNames }: Props) {
  const [tab, setTab] = useState<"contractors" | "contracts">("contractors");
  const [query, setQuery] = useState("");
  const [trade, setTrade] = useState("all");
  const [behindOnly, setBehindOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const trades = useMemo(() => [...new Set(contractors.map((c) => c.trade))].sort(), [contractors]);
  const visible = contractors.filter(
    (c) =>
      (trade === "all" || c.trade === trade) &&
      (!behindOnly || c.projects.some((p) => p.behind)) &&
      (!query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const open = contractors.find((c) => c.id === openId);
  // Floor zones of each contractor (from the blocks of all sites)
  const zones = Object.groupBy(useAllZones(), (z) => z.contractorId);
  // Like the dashboard key alert: counts behind-schedule assignments
  const behindCount = contractors.reduce((s, c) => s + c.projects.filter((p) => p.behind).length, 0);

  const stats = [
    { label: "Contractors", value: contractors.length, icon: Users },
    { label: "Workers on site today", value: contractors.reduce((s, c) => s + c.workersToday, 0), icon: HardHat },
    { label: "Behind schedule", value: behindCount, icon: AlertCircle, tone: "text-warning" },
    { label: "Active contracts", value: contracts.filter((c) => c.status !== "completed").length, icon: FileText },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-surface p-3">
            <p className="flex items-center gap-1.5 text-xs text-muted"><s.icon size={14} className={s.tone} /> {s.label}</p>
            <p className="mt-1 text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {(["contractors", "contracts"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium capitalize", tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground")}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "contracts" ? (
        <ContractsTable contracts={contracts} contractors={contractors} projectNames={projectNames} />
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search contractor…" className={cn(selectClass, "w-full pl-9")} />
            </div>
            <select value={trade} onChange={(e) => setTrade(e.target.value)} className={selectClass} aria-label="Filter by trade">
              <option value="all">All trades</option>
              {trades.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={behindOnly} onChange={(e) => setBehindOnly(e.target.checked)} className="accent-[var(--primary)]" />
              Behind schedule only
            </label>
          </div>

          {visible.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface py-14 text-center">
              <SearchX size={28} className="text-muted" />
              <p className="mt-3 font-medium">No contractors match your filters</p>
              <button onClick={() => { setQuery(""); setTrade("all"); setBehindOnly(false); }} className={cn(buttonStyles("outline"), "mt-4")}>Clear filters</button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((c) => {
                const behind = c.projects.filter((p) => p.behind).length;
                return (
                  <button key={c.id} onClick={() => setOpenId(c.id)} className="rounded-2xl border border-border bg-surface p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-sm font-semibold text-primary">{initials(c.name)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{c.name}</p>
                        <p className="text-xs text-muted">{c.trade}</p>
                      </div>
                      <span className="flex items-center gap-1 text-sm font-medium"><Star size={14} className="fill-amber-400 text-amber-400" />{c.rating.toFixed(1)}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      {[["Sites", c.projects.length], ["Workers", c.workersToday], ["Open issues", c.openIssues]].map(([l, v]) => (
                        <div key={l} className="rounded-lg bg-surface-muted py-2">
                          <p className="text-base font-semibold">{v}</p>
                          <p className="text-[11px] text-muted">{l}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
                      <Layers size={13} className="mt-px shrink-0" />
                      <span className="line-clamp-2">
                        {zones[c.id]?.map((z) => `${z.blockName} · F${z.from}–${z.to}`).join(", ") || "No floors assigned"}
                      </span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {behind > 0 && <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">Behind on {behind} site{behind > 1 && "s"}</span>}
                      {c.contracts.map((k) => (
                        <span key={k.id} className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", contractStatusMeta[k.status].badge)}>{k.type}</span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {open && <ContractorDrawer contractor={open} zones={zones[open.id] ?? []} projectNames={projectNames} onClose={() => setOpenId(null)} />}
    </div>
  );
}
