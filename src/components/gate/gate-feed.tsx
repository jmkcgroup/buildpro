"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboards } from "@/lib/config";

// Live data from the Gatekeeper dashboard, through its hidden /bridge page (frontend only, so both
// dashboards must be open in the same browser). When the backend exists, replace this file with an API call.
// The same file is in the Super Admin, the Project Manager and the Contractor dashboard.
const GATE = new URL(dashboards.find((d) => d.title === "Gatekeeper")!.url).origin;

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

export const noAnswer = `No answer from the Gatekeeper dashboard (${GATE}). Check that it is running.`;
const noop = () => () => {};

// background: show the page at once, without waiting for the gate
export function GateFeed({ contractor, background, children }: { contractor?: string; background?: boolean; children: React.ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [data, setData] = useState<GateData | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  // The frame must not be in the server's HTML: it could be ready before this page listens
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  const [slow, setSlow] = useState(false);
  const answers = useRef(new Map<string, (ok: boolean) => void>());

  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, GATE);

  // true = saved at the gate
  const command = (type: string, body: object) => new Promise<boolean>((resolve) => {
    const key = `${type}-${Date.now()}-${answers.current.size}`;
    const done = (ok: boolean) => { clearTimeout(timer); answers.current.delete(key); resolve(ok); };
    const timer = setTimeout(() => done(false), 5000);
    answers.current.set(key, done);
    send({ ...body, type, key });
  });

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== GATE || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "gate:ready") send({ type: "gate:get", contractor });
      if (e.data?.type === "gate:data") setData(e.data.data);
      if (e.data?.type === "gate:photo") setPhotos((p) => ({ ...p, [e.data.id]: e.data.url }));
      if (e.data?.type === "gate:decided") answers.current.get(e.data.key)?.(e.data.ok === true);
    };
    window.addEventListener("message", onMessage);
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => { window.removeEventListener("message", onMessage); clearTimeout(timer); };
  }, [contractor]);

  return (
    <>
      {/* a new contractor gets a new frame, so the old one's data cannot stay */}
      {inBrowser && <iframe key={contractor} ref={frame} src={`${GATE}/bridge`} title="Gatekeeper data" aria-hidden tabIndex={-1} className="hidden" />}
      {data || background ? <Ctx.Provider value={{ data, slow, photos, askPhoto: (id) => send({ type: "gate:photo", id }), command }}>{children}</Ctx.Provider> : (
        <p role="status" className="rounded-xl border border-border bg-surface px-4 py-10 text-center text-sm text-muted">
          {slow ? noAnswer : "Loading gate data…"}
        </p>
      )}
    </>
  );
}

// Same screens, with data the server already has (no hidden frame)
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
