"use client";

import { useState } from "react";
import { HardHat, Truck, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { Drawer, Empty, Field, fieldClass, tableWrap, td, th } from "@/components/stock/ui";
import { cameIn, gateDay, GatePhoto, gateTime, materialText, useGateData, type GateEntry } from "./gate-feed";

type Kind = GateEntry["kind"];
const kinds: Record<Kind, { label: string; icon: typeof Truck }> = {
  labour: { label: "Labour", icon: HardHat }, team: { label: "Team", icon: Users }, visitor: { label: "Visitors", icon: UserRound }, vehicle: { label: "Vehicles", icon: Truck },
};
const statusMeta: Record<GateEntry["status"], { label: string; tone: string }> = {
  inside: { label: "Inside", tone: "bg-success/10 text-success" }, out: { label: "Left", tone: "bg-surface-muted text-muted" },
  rejected: { label: "Rejected", tone: "bg-danger/10 text-danger" }, cancelled: { label: "Cancelled", tone: "bg-danger/10 text-danger" },
};
const Pill = ({ tone, children }: { tone: string; children: React.ReactNode }) => <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", tone)}>{children}</span>;
const warn = "bg-warning/10 text-warning";
const who = (e: GateEntry) => (e.vehicleNo ? `${e.vehicleNo} (${e.name})` : e.name);
const notReturned = (e: GateEntry) => e.status === "out" && (e.badgeReturned === false || (e.helmetsReturned !== undefined && e.helmetsReturned < (e.helmets ?? 0)));

function Details({ e, onClose }: { e: GateEntry; onClose: () => void }) {
  const rows: [string, React.ReactNode][] = [
    [e.kind === "labour" ? "Contractor" : e.kind === "team" ? "Role" : "Company", e.detail], ["Mobile", e.mobile], ["Aadhaar", e.aadhaarLast4 && `XXXX ${e.aadhaarLast4}`],
    ["People", e.people], ["Vehicle type", e.vehicleType], ["Driving licence", e.licence], ["Whom to meet", e.meet], ["Purpose", e.purpose],
    ["Badge", e.badge && `${e.badge}${e.badgeReturned === false ? " (not returned)" : ""}`],
    ["Helmets", e.helmets ? `${e.helmets} given${e.helmetsReturned !== undefined ? `, ${e.helmetsReturned} returned` : ""}` : ""],
    ["Challan", e.challan], ["Material in", materialText(e.materials)],
    ["Material out", e.materialOut && `${materialText(e.materialOut.items)} : ${e.materialOut.reason}`],
    [e.status === "rejected" ? "Reached gate" : "In", `${gateTime(e.inAt)} by ${e.by}`], ["Out", e.outAt && `${gateTime(e.outAt)} by ${e.outBy ?? "—"}`],
    [e.status === "rejected" ? "Rejected because" : "Reason for going out", e.note],
  ];
  return (
    <Drawer title={e.id} onClose={onClose} badges={<Pill tone={statusMeta[e.status].tone}>{statusMeta[e.status].label}</Pill>}>
      <p className="text-lg font-semibold">{who(e)}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
      <GatePhoto id={e.photo} label={e.kind === "vehicle" ? "Driver" : "Photo"} />
      <GatePhoto id={e.vehiclePhoto} label="Vehicle" />
      <GatePhoto id={e.challanPhoto} label="Challan" />
      {e.corrections && (
        <div>
          <p className="mb-2 text-sm font-semibold">Corrections</p>
          <ul className="space-y-2 text-sm">{e.corrections.map((c, i) => <li key={i} className="rounded-lg bg-surface-muted p-3"><p>{c.change}</p><p className="text-xs text-muted">{c.reason} · {c.by}, {gateTime(c.at)}</p></li>)}</ul>
        </div>
      )}
    </Drawer>
  );
}

export function GatekeeperView() {
  const { site, onDuty, now, lateAfter, workers, entries } = useGateData();
  const today = gateDay(now);
  const [kind, setKind] = useState<Kind | "all">("all");
  const [day, setDay] = useState("");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = entries.find((e) => e.id === openId);

  const inside = entries.filter((e) => e.status === "inside");
  const contractors = [...new Set(workers.map((w) => w.contractor))].map((name) => {
    const mine = workers.filter((w) => w.contractor === name);
    const todays = entries.filter((e) => e.kind === "labour" && e.detail === name && cameIn(e) && gateDay(e.inAt) === today);
    return { name, total: mine.length, came: new Set(todays.map((e) => e.personId)).size, late: todays.filter((e) => e.late).length, inside: inside.filter((e) => e.kind === "labour" && e.detail === name).length };
  });

  const q = query.trim().toLowerCase();
  const rows = entries
    .filter((e) => (kind === "all" || e.kind === kind) && (!day || gateDay(e.inAt) === day))
    .filter((e) => !q || [e.id, e.name, e.detail, e.mobile, e.vehicleNo, e.challan, e.meet, materialText(e.materials)].join(" ").toLowerCase().includes(q))
    .sort((a, b) => b.inAt.localeCompare(a.inAt));
  const chip = (active: boolean) => cn("rounded-full px-3 py-1.5 text-xs font-medium transition-colors", active ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground");

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted"><span className="font-medium text-foreground">{site}</span> · On duty: {onDuty} · Updated {gateTime(now)}</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(Object.keys(kinds) as Kind[]).map((k) => {
          const { icon: Icon, label } = kinds[k];
          return (
            <div key={k} className="rounded-2xl border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-sm text-muted"><Icon size={16} className="text-primary" />{label} inside</p>
              <p className="mt-1 text-2xl font-semibold">{inside.filter((e) => e.kind === k).reduce((n, e) => n + (k === "vehicle" ? 1 : e.people), 0)}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardTitle title="Labour today by contractor" />
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="pb-2 font-medium">Contractor</th><th className="font-medium">Inside</th><th className="font-medium">Came</th><th className="font-medium">Late</th><th className="font-medium">Total</th></tr></thead>
            <tbody>{contractors.map((c) => <tr key={c.name} className="border-t border-border tabular-nums"><td className="py-2 font-medium">{c.name}</td><td>{c.inside}</td><td>{c.came}</td><td>{c.late}</td><td>{c.total}</td></tr>)}</tbody>
          </table>
          <p className="mt-2 text-xs text-muted">Late after {lateAfter}</p>
        </Card>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <div className="flex flex-wrap gap-1">{(["all", ...Object.keys(kinds)] as (Kind | "all")[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>{k === "all" ? "All entries" : kinds[k].label}</button>)}</div>
          <Field label="Date" className="ml-auto"><input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} className={fieldClass} /></Field>
          <Field label="Search"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, vehicle, challan" className={fieldClass} /></Field>
        </div>
        <div className={tableWrap}>
          {rows.length === 0 ? <Empty text="No gate entries match." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="bg-surface-muted text-left text-xs text-muted"><tr>{["Entry", "Who", "In", "Out", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-border">
                  {rows.map((e) => (
                    <tr key={e.id} onClick={() => setOpenId(e.id)} className="cursor-pointer hover:bg-surface-muted">
                      <td className={td}><button type="button" className="font-mono text-xs text-primary">{e.id}</button><p className="text-xs text-muted">{kinds[e.kind].label}</p></td>
                      <td className={td}><p className="font-medium">{who(e)}</p><p className="text-xs text-muted">{e.detail}{e.people > 1 && ` · ${e.people} people`}</p></td>
                      <td className={cn(td, "whitespace-nowrap tabular-nums")}>{gateTime(e.inAt)}</td>
                      <td className={cn(td, "whitespace-nowrap tabular-nums")}>{gateTime(e.outAt)}</td>
                      <td className={td}><div className="flex flex-wrap gap-1">
                        <Pill tone={statusMeta[e.status].tone}>{statusMeta[e.status].label}</Pill>
                        {e.late && <Pill tone={warn}>Late</Pill>}
                        {notReturned(e) && <Pill tone="bg-danger/10 text-danger">Not returned</Pill>}
                        {e.corrections && <Pill tone="bg-info/10 text-info">Corrected</Pill>}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {opened && <Details key={opened.id} e={opened} onClose={() => setOpenId(null)} />}
    </div>
  );
}
