"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { gateCommand, gatePhoto, savedGate } from "@/lib/gate-feed-actions";

// Gate data. Only what is saved in the backend is shown.

export type GateWorker = { id: string; name: string; contractor: string; skill: string; phone?: string; aadhaarLast4?: string; photo?: string; kyc: "verified" | "pending"; replacement?: string };
type Material = { item: string; qty: string; unit: string };
export type GateEntry = {
  id: string; kind: "labour" | "team" | "visitor" | "vehicle"; status: "inside" | "out" | "rejected" | "cancelled";
  personId?: string; name: string; detail: string; inAt: string; outAt?: string; by: string; outBy?: string; note?: string; people: number; late: boolean;
  mobile?: string; aadhaarLast4?: string; photo?: string;
  meet?: string; purpose?: string; badge?: string; badgeReturned?: boolean; helmets?: number; helmetsReturned?: number;
  vehicleNo?: string; vehicleType?: string; licence?: string; challan?: string; challanPhoto?: string; vehiclePhoto?: string;
  materials?: Material[]; materialOut?: { items: Material[]; reason: string; askedAt: string };
  corrections?: { at: string; by: string; reason: string; change: string }[];
};
export type GateIssue = { id: string; kind: "theft" | "fight" | "damage" | "safety"; where: string; text: string; photo: string; at: string; by: string };
export type Expected = { id: string; name: string; company: string; mobile?: string; meet: string; purpose: string; day: string; time?: string; by: string; status: "waiting" | "arrived" | "cancelled" };
export type Blocked = { id: string; name?: string; mobile?: string; vehicleNo?: string; reason: string; by: string; at: string };
export type GateData = { site: string; siteId: string; lateAfter: string; onDuty: string; now: string; workers: GateWorker[]; entries: GateEntry[]; issues?: GateIssue[]; expected?: Expected[]; blacklist?: Blocked[] };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const gateDay = (at: string) => at.slice(0, 10);
export const gateTime = (at?: string) => (at ? `${Number(at.slice(8, 10))} ${MONTHS[Number(at.slice(5, 7)) - 1]}, ${at.slice(11, 16)}` : "—");
export const materialText = (list?: Material[]) => (list ?? []).map((m) => [m.qty, m.unit, m.item].filter(Boolean).join(" ")).join(", ");
export const cameIn = (e: GateEntry) => e.status === "inside" || e.status === "out";


type Value = { data: GateData | null; slow: boolean; photos: Record<string, string>; askPhoto: (id: string) => void; command: (type: string, body: object) => Promise<boolean> };
const Ctx = createContext<Value | null>(null);
// data is null until the gate answers
export function useGateFeed() {
  const v = useContext(Ctx);
  if (!v) throw new Error("GateFeed missing");
  return v;
}
// Only for pages inside a GateFeed without "background"
export const useGateData = () => useGateFeed().data!;

export const noAnswer = "Could not load the gate records. Check the connection.";

// background: show the page at once, without waiting for the records
export function GateFeed({ contractor, background, children }: { contractor?: string; background?: boolean; children: React.ReactNode }) {
  const [data, setData] = useState<GateData | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [slow, setSlow] = useState(false);
  const load = () => savedGate().then((rows) => { if (rows) setData(rows); setSlow(!rows); }).catch(() => setSlow(true));
  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [contractor]);
  const askPhoto = (id: string) => {
    gatePhoto(id).then((url) => setPhotos((p) => ({ ...p, [id]: url }))).catch(() => {});
  };
  // true = saved in the backend
  const command = async (type: string, body: object) => {
    const ok = await gateCommand(type, body as Record<string, unknown>).catch(() => false);
    await load();
    return ok;
  };

  return (
    <>
      {data || background ? <Ctx.Provider value={{ data, slow, photos, askPhoto, command }}>{children}</Ctx.Provider> : (
        <p role="status" className="rounded-xl border border-border bg-surface px-4 py-10 text-center text-sm text-muted">
          {slow ? noAnswer : "Loading gate data…"}
        </p>
      )}
    </>
  );
}

// Same screens, with data the server already has
export function SavedGate({ data, photos, children }: { data: GateData; photos: Record<string, string>; children: React.ReactNode }) {
  return <Ctx.Provider value={{ data, slow: false, photos, askPhoto: () => {}, command: async () => false }}>{children}</Ctx.Provider>;
}

export function GatePhoto({ id, label }: { id?: string; label: string }) {
  const { photos, askPhoto } = useContext(Ctx)!;
  const url = id ? photos[id] : undefined;
  const missing = !!id && url === undefined;
  useEffect(() => { if (id && missing) askPhoto(id); }, [id, missing, askPhoto]);
  if (!id) return null;
  return (
    <figure className="space-y-1">
      <figcaption className="text-xs text-muted">{label}</figcaption>
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt={label} className="w-full rounded-lg border border-border" />
        : <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">{url === "" ? "Photo not found on this device" : "Loading photo…"}</p>}
    </figure>
  );
}
