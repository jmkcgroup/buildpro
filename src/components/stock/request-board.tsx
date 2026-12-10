"use client";

import { useState } from "react";
import { CircleCheck, Clock, Plus, Receipt, Truck } from "lucide-react";
import { canAct, type Role, type Status } from "@/lib/stock-flow";
import { useRole, useStockData } from "@/lib/stock-store";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { RequestDrawer } from "./request-drawer";
import { RequestForm } from "./request-form";
import { RequestTable } from "./request-table";

const CAN_REQUEST: Role[] = ["junior", "senior", "contractor", "pm"];
type Filter = "all" | "mine" | Status;
const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" }, { id: "mine", label: "Needs my action" }, { id: "pending", label: "In approval" },
  { id: "dispatched", label: "Material sent" }, { id: "closed", label: "Received" }, { id: "rejected", label: "Rejected" },
];

export function RequestBoard() {
  const { requests } = useStockData();
  const [role] = useRole();
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const count = (s: Status) => requests.filter((r) => r.status === s).length;
  const mineCount = requests.filter((r) => canAct(r, role)).length;
  const rows = requests.filter((r) => (filter === "all" ? true : filter === "mine" ? canAct(r, role) : r.status === filter));

  const tiles = [
    { label: "Needs my action", value: mineCount, icon: Clock, tone: "bg-primary/10 text-primary" },
    { label: "In approval", value: count("pending"), icon: Clock, tone: "bg-warning/10 text-warning" },
    { label: "Material sent", value: count("dispatched"), icon: Truck, tone: "bg-info/10 text-info" },
    { label: "Payment due", value: requests.filter((r) => r.invoice && !r.invoice.paidOn).length, icon: Receipt, tone: "bg-danger/10 text-danger" },
    { label: "Received", value: count("closed"), icon: CircleCheck, tone: "bg-success/10 text-success" },
  ];

  return (
    <>
      <PageHeader
        title="Stock Requests"
        description="Contractor → Project Manager → Store Keeper → Superadmin → Accountant → Store Keeper sends material."
        actions={
          <>
            <button onClick={() => setCreating(true)} disabled={!CAN_REQUEST.includes(role)} title={CAN_REQUEST.includes(role) ? undefined : "Your role cannot raise a stock request"}
              className={cn(buttonStyles("primary"), "disabled:opacity-50")}>
              <Plus size={16} /> New request
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}><t.icon size={16} /></span>
            <p className="mt-3 text-2xl font-semibold tabular-nums">{t.value}</p>
            <p className="text-xs text-muted">{t.label}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-1">
        {filters.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", filter === f.id ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground")}>
            {f.label}
          </button>
        ))}
      </div>

      <RequestTable rows={rows} role={role} onOpen={setOpen} empty="No stock requests match this filter." />

      {open && <RequestDrawer id={open} onClose={() => setOpen(null)} />}
      {creating && <RequestForm onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); setOpen(id); }} />}
    </>
  );
}
