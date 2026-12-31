"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, DoorOpen, LogIn, LogOut, Plus, ShieldAlert, Trash2, Truck } from "lucide-react";
import { gateKindMeta, gateStatusMeta, type GateKind, type GateStatus } from "@/data/gate-pass";
import { useSites, siteName } from "@/lib/use-sites";
import { usePasses } from "@/lib/use-passes";
import { duration, fmtDT, nowLocal } from "@/lib/stock-flow";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { areaClass, Drawer, Empty, Field, fieldClass, Modal, td, th, tableWrap } from "@/components/stock/ui";

const maskId = (s?: string) => (s ? `XXXX ${s.replace(/\s/g, "").slice(-4)}` : "—");

// Make the photo a small thumbnail (to save space in browser storage)
function fileToThumb(file: File, max = 280): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => resolve("");
    img.src = url;
  });
}

function PhotoInput({ label, value, onChange }: { label: string; value?: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt={label} className="h-10 w-10 rounded-lg object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-muted text-[10px] text-muted">none</span>}
        <input type="file" accept="image/*" capture="environment" className="w-full text-xs"
          onChange={async (e) => { const f = e.target.files?.[0]; if (f) onChange(await fileToThumb(f)); }} />
      </div>
    </Field>
  );
}

function GateForm({ onClose, onSaved }: { onClose: () => void; onSaved: (id: string) => void }) {
  const [kind, setKind] = useState<GateKind>("material");
  const [f, setF] = useState({ siteId: "", company: "", vehicleNo: "", vehicleType: "", driverName: "", driverMobile: "", aadhaar: "", licence: "", companyCard: "", challan: "", peopleCount: "1", peopleNames: "", purpose: "", inTime: nowLocal(), verifiedBy: "", remark: "" });
  const [driverPhoto, setDriverPhoto] = useState("");
  const [vehiclePhoto, setVehiclePhoto] = useState("");
  const [materials, setMaterials] = useState([{ item: "", qty: "", unit: "" }]);
  const [err, setErr] = useState("");
  const sites = useSites();
  const { savePass } = usePasses();
  // one number for this form, so "Try again" cannot make a second pass
  const [passId] = useState(() => `GP-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 4).toUpperCase()}`);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const siteId = f.siteId || (sites.length === 1 ? sites[0].slug : ""); // never guess between sites
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const isMaterial = kind === "material";
  const idsGiven = [f.aadhaar, f.licence, f.companyCard].filter((x) => x.trim()).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.driverName.trim() || !/^[+\d\s-]{8,}$/.test(f.driverMobile.trim())) return setErr(`${isMaterial ? "Driver" : "Visitor"} name and a valid mobile no. are required.`);
    if (isMaterial && !f.vehicleNo.trim()) return setErr("Vehicle number is required.");
    if (!f.verifiedBy.trim()) return setErr("Enter the gate keeper who verified.");
    if (!siteId) return setErr(sites.length ? "Select the site." : "Not saved: no site is given to this login.");
    setBusy(true);
    setErr("");
    const error = await savePass({
      id: passId, kind, siteId, company: f.company.trim(), vehicleNo: f.vehicleNo.trim().toUpperCase(), vehicleType: f.vehicleType.trim(),
      vehiclePhoto, driverName: f.driverName.trim(), driverMobile: f.driverMobile.trim(), driverPhoto,
      aadhaar: f.aadhaar.trim(), licence: f.licence.trim(), companyCard: f.companyCard.trim(),
      materials: isMaterial ? materials.filter((m) => m.item.trim()) : [], challan: f.challan.trim(),
      peopleCount: Number(f.peopleCount) || 1, peopleNames: f.peopleNames.trim(), purpose: f.purpose.trim(),
      inTime: f.inTime, verified: idsGiven > 0, verifiedBy: f.verifiedBy.trim(), remark: f.remark.trim(), status: "inside",
    });
    setBusy(false);
    if (error) { setFailed(true); return setErr(`Not saved: ${error}`); }
    onSaved(passId);
    onClose();
  }

  return (
    <Modal title="New gate pass" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Entry type">
            <select value={kind} onChange={(e) => setKind(e.target.value as GateKind)} className={fieldClass}>
              {(Object.keys(gateKindMeta) as GateKind[]).map((k) => <option key={k} value={k}>{gateKindMeta[k]}</option>)}
            </select>
          </Field>
          <Field label="Site"><select value={siteId} onChange={set("siteId")} className={fieldClass}><option value="">Select site</option>{sites.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></Field>
          <Field label="In time"><input type="datetime-local" value={f.inTime} onChange={set("inTime")} className={fieldClass} /></Field>
        </div>

        <Field label={isMaterial ? "Company / vendor" : "Company / visiting from"}><input value={f.company} onChange={set("company")} className={fieldClass} /></Field>

        {isMaterial && (
          <div className="space-y-3">
            <p className="text-sm font-semibold">Vehicle</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Vehicle no."><input value={f.vehicleNo} onChange={set("vehicleNo")} placeholder="MH12 AB 1234" className={fieldClass} /></Field>
              <Field label="Vehicle type"><input value={f.vehicleType} onChange={set("vehicleType")} placeholder="Truck / Tempo / Mixer" className={fieldClass} /></Field>
            </div>
            <PhotoInput label="Vehicle photo" value={vehiclePhoto} onChange={setVehiclePhoto} />
          </div>
        )}

        <div className="space-y-3">
          <p className="text-sm font-semibold">{isMaterial ? "Driver" : "Visitor"} details & verification</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input value={f.driverName} onChange={set("driverName")} className={fieldClass} /></Field>
            <Field label="Mobile no."><input value={f.driverMobile} onChange={set("driverMobile")} className={fieldClass} /></Field>
            <Field label="Aadhaar card no."><input value={f.aadhaar} onChange={set("aadhaar")} inputMode="numeric" className={fieldClass} /></Field>
            {isMaterial && <Field label="Driving licence no."><input value={f.licence} onChange={set("licence")} className={fieldClass} /></Field>}
            <Field label="Company ID card no."><input value={f.companyCard} onChange={set("companyCard")} className={fieldClass} /></Field>
          </div>
          <PhotoInput label={`${isMaterial ? "Driver" : "Visitor"} photo`} value={driverPhoto} onChange={setDriverPhoto} />
        </div>

        {isMaterial ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold">Material on the vehicle</p>
            {materials.map((m, i) => (
              <div key={i} className="grid grid-cols-[1fr_80px_80px_auto] gap-2">
                <input value={m.item} onChange={(e) => setMaterials(materials.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} placeholder="Item" className={fieldClass} />
                <input value={m.qty} onChange={(e) => setMaterials(materials.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} placeholder="Qty" className={fieldClass} />
                <input value={m.unit} onChange={(e) => setMaterials(materials.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))} placeholder="Unit" className={fieldClass} />
                <button type="button" aria-label="Remove row" disabled={materials.length === 1} onClick={() => setMaterials(materials.filter((_, j) => j !== i))} className="rounded-lg px-2 text-muted hover:bg-surface-muted disabled:opacity-40"><Trash2 size={15} /></button>
              </div>
            ))}
            <button type="button" onClick={() => setMaterials([...materials, { item: "", qty: "", unit: "" }])} className="text-xs font-medium text-primary">+ Add another item</button>
            <Field label="Challan / invoice no."><input value={f.challan} onChange={set("challan")} className={fieldClass} /></Field>
          </div>
        ) : (
          <Field label="Purpose of visit"><input value={f.purpose} onChange={set("purpose")} className={fieldClass} /></Field>
        )}

        <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
          <Field label="People came"><input type="number" min={1} value={f.peopleCount} onChange={set("peopleCount")} className={fieldClass} /></Field>
          <Field label="Names (optional)"><input value={f.peopleNames} onChange={set("peopleNames")} className={fieldClass} /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Verified by (gate keeper)"><input value={f.verifiedBy} onChange={set("verifiedBy")} className={fieldClass} /></Field>
          <Field label="Remark (optional)"><textarea value={f.remark} onChange={set("remark")} rows={1} className={areaClass} /></Field>
        </div>
        <p className="text-xs text-muted">{idsGiven > 0 ? `${idsGiven} ID document(s) recorded — marked as verified.` : "No ID document number entered — pass will be marked “documents pending”."}</p>
        {err && <p className="text-xs text-danger">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles("outline")}>Cancel</button>
          <button type="submit" disabled={busy} className={buttonStyles("primary")}>{busy ? "Saving…" : failed ? "Try again" : "Allow entry"}</button>
        </div>
      </form>
    </Modal>
  );
}

function GateDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { passes, savePass } = usePasses();
  useSites();
  const p = passes.find((x) => x.id === id);
  if (!p) return null;
  const set = async (status: GateStatus) => {
    const error = await savePass({ ...p, status, outTime: nowLocal() });
    if (error) window.alert(`Not saved: ${error}`);
  };

  const rows: [string, string][] = [
    ["Site", siteName(p.siteId)],
    ["Company", p.company || "—"],
    ...(p.kind === "material" ? ([["Vehicle", `${p.vehicleNo ?? "—"} · ${p.vehicleType || "—"}`], ["Challan / invoice", p.challan || "—"]] as [string, string][]) : [["Purpose", p.purpose || "—"] as [string, string]]),
    [p.kind === "material" ? "Driver" : "Visitor", p.driverName],
    ["Mobile", p.driverMobile],
    ["Aadhaar", maskId(p.aadhaar)],
    ...(p.kind === "material" ? ([["Driving licence", p.licence || "—"]] as [string, string][]) : []),
    ["Company ID card", p.companyCard || "—"],
    ["People came", `${p.peopleCount}${p.peopleNames ? ` · ${p.peopleNames}` : ""}`],
    ["In time", fmtDT(p.inTime)],
    ["Out time", p.outTime ? `${fmtDT(p.outTime)} (${duration(p.inTime, p.outTime)} inside)` : "—"],
    ["Verified by", p.verifiedBy],
  ];

  return (
    <Drawer title={p.id} onClose={onClose}
      badges={<><span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium">{gateKindMeta[p.kind]}</span><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", gateStatusMeta[p.status].badge)}>{gateStatusMeta[p.status].label}</span></>}
      footer={
        <div className="flex gap-2">
          {p.status === "inside" && <button onClick={() => set("exited")} className={cn(buttonStyles("primary"), "flex-1")}><LogOut size={16} /> Mark exit</button>}
          {p.status === "inside" && <button onClick={() => set("rejected")} className={cn(buttonStyles("outline"), "text-danger")}>Reject entry</button>}
          {p.kind === "material" && p.status !== "rejected" && (
            <Link href={`/stock-keeper?tab=grn&gate=${p.id}`} className={cn(buttonStyles("outline"), "flex-1")}><Truck size={16} /> Create GRN</Link>
          )}
        </div>
      }>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.driverPhoto ? <img src={p.driverPhoto} alt="Driver" className="h-16 w-16 rounded-xl object-cover" /> : <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-muted text-xs text-muted">No photo</span>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.vehiclePhoto && <img src={p.vehiclePhoto} alt="Vehicle" className="h-16 w-24 rounded-xl object-cover" />}
        <p className={cn("flex items-center gap-1 text-sm font-medium", p.verified ? "text-success" : "text-warning")}>
          {p.verified ? <BadgeCheck size={16} /> : <ShieldAlert size={16} />}{p.verified ? "Documents verified" : "Documents pending"}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {rows.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
      </dl>
      {p.materials.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold">Material</p>
          <ul className="space-y-1 text-sm">{p.materials.map((m, i) => <li key={i} className="rounded-lg bg-surface-muted px-3 py-2">{m.qty} {m.unit} · {m.item}</li>)}</ul>
        </div>
      )}
      {p.remark && <p className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-muted">{p.remark}</p>}
    </Drawer>
  );
}

export function GatePassView() {
  const { passes, error } = usePasses();
  useSites();
  const [kind, setKind] = useState<GateKind | "all">("all");
  const [status, setStatus] = useState<GateStatus | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const rows = passes.filter((p) => (kind === "all" || p.kind === kind) && (status === "all" || p.status === status));
  const tiles = [
    { label: "Inside now", value: passes.filter((p) => p.status === "inside").length, icon: LogIn, tone: "bg-success/10 text-success" },
    { label: "Total entries", value: passes.length, icon: DoorOpen, tone: "bg-info/10 text-info" },
    { label: "Material vehicles", value: passes.filter((p) => p.kind === "material").length, icon: Truck, tone: "bg-primary/10 text-primary" },
    { label: "Documents pending", value: passes.filter((p) => !p.verified).length, icon: ShieldAlert, tone: "bg-warning/10 text-warning" },
  ];
  const chip = (active: boolean) => cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", active ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-foreground");

  return (
    <>
      <PageHeader title="Gate Pass" description="Trucks, material deliveries and site visitors: who came, what they brought, and when."
        actions={<button onClick={() => setCreating(true)} className={buttonStyles("primary")}><Plus size={16} /> New gate pass</button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}><t.icon size={16} /></span>
            <p className="mt-3 text-2xl font-semibold tabular-nums">{t.value}</p>
            <p className="text-xs text-muted">{t.label}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-x-6 gap-y-2">
        <div className="flex flex-wrap gap-1">
          {(["all", "material", "visitor", "other"] as const).map((k) => <button key={k} onClick={() => setKind(k)} className={chip(kind === k)}>{k === "all" ? "All types" : gateKindMeta[k]}</button>)}
        </div>
        <div className="flex flex-wrap gap-1">
          {(["all", "inside", "exited", "rejected"] as const).map((s) => <button key={s} onClick={() => setStatus(s)} className={chip(status === s)}>{s === "all" ? "Any status" : gateStatusMeta[s].label}</button>)}
        </div>
      </div>

      {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}

      <div className={tableWrap}>
        {rows.length === 0 ? <Empty text="No gate passes match." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-surface-muted text-left text-xs text-muted">
                <tr><th className={th}>Pass</th><th className={th}>Vehicle / visitor</th><th className={th}>Driver / person</th><th className={th}>Material</th><th className={th}>In / Out</th><th className={th}>Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((p) => (
                  <tr key={p.id} onClick={() => setOpen(p.id)} className="cursor-pointer hover:bg-surface-muted">
                    <td className={td}><p className="font-mono text-xs">{p.id}</p><p className="text-xs text-muted">{gateKindMeta[p.kind]}</p></td>
                    <td className={td}><p className="font-medium">{p.vehicleNo || p.company || "—"}</p><p className="text-xs text-muted">{p.company}{p.vehicleType && ` · ${p.vehicleType}`}</p></td>
                    <td className={td}>{p.driverName}<p className="text-xs text-muted">{p.peopleCount} {p.peopleCount === 1 ? "person" : "people"} · {siteName(p.siteId)}</p></td>
                    <td className={cn(td, "text-muted")}>{p.materials.map((m) => `${m.qty} ${m.unit} ${m.item}`).join(", ") || "—"}</td>
                    <td className={cn(td, "tabular-nums")}>{fmtDT(p.inTime)}<p className="text-xs text-muted">{p.outTime ? fmtDT(p.outTime) : "—"}</p></td>
                    <td className={td}>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", gateStatusMeta[p.status].badge)}>{gateStatusMeta[p.status].label}</span>
                      {!p.verified && <p className="mt-1 text-[11px] text-warning">Docs pending</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && <GateDrawer id={open} onClose={() => setOpen(null)} />}
      {creating && <GateForm onClose={() => setCreating(false)} onSaved={setOpen} />}
    </>
  );
}
