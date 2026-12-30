"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboards } from "@/lib/config";
import { gateCommand, gatePhoto, savedGate } from "@/lib/gate-feed-actions";

// Gate data. Saved records come from the backend; what is only at the gate (sample data) still comes through
// the Gatekeeper's hidden /bridge page.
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


// The gate's own numbers are part of the saved ones ("abc123-GE-1001" is "GE-1001" there)
const gateId = (id: string) => id.replace(/^[a-z0-9]+-(?=G[EI]-)/, "");
function merge(saved: GateData | null, bridged: GateData | null): GateData | null {
  if (!saved || !bridged) return bridged ?? saved;
  const seen = new Set(saved.entries.map((e) => `${gateId(e.id)}|${e.inAt}`));
  const labour = new Set(saved.entries.map((e) => `${e.personId}|${e.inAt.slice(0, 10)}`));
  const workers = new Set(saved.workers.map((w) => w.id));
  const reports = new Set((saved.issues ?? []).map((i) => `${gateId(i.id)}|${i.at}`));
  const local = <T extends { id: string }>(list: T[] = []) => list.filter((x) => !x.id.startsWith("S:"));
  return {
    ...bridged,
    workers: [...saved.workers, ...bridged.workers.filter((w) => !workers.has(w.id))],
    entries: [...saved.entries, ...bridged.entries.filter((e) => !seen.has(`${e.id}|${e.inAt}`) && !(e.personId && labour.has(`${e.personId}|${e.inAt.slice(0, 10)}`)))].sort((a, b) => b.inAt.localeCompare(a.inAt)),
    issues: [...(saved.issues ?? []), ...(bridged.issues ?? []).filter((i) => !reports.has(`${i.id}|${i.at}`))],
    expected: [...(saved.expected ?? []), ...local(bridged.expected)],
    blacklist: [...(saved.blacklist ?? []), ...local(bridged.blacklist)],
  };
}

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
  const [saved, setSaved] = useState<GateData | null>(null);
  const load = () => savedGate().then((rows) => { if (rows) setSaved(rows); }).catch(() => {});
  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);
  // saved photos and new visitor / block orders go to the backend; the rest is asked at the gate
  const askPhoto = (id: string) => {
    if (id.startsWith("/uploads/")) gatePhoto(id).then((url) => setPhotos((p) => ({ ...p, [id]: url }))).catch(() => {});
    else send({ type: "gate:photo", id });
  };
  const order = async (type: string, body: object) => {
    const c = body as { op?: string; id?: string };
    if (c.op !== "add" && !c.id?.startsWith("S:")) return command(type, body);
    const ok = await gateCommand(type, body as Record<string, unknown>);
    await load();
    return ok;
  };
  const shown = merge(saved, data);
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
      {shown || background ? <Ctx.Provider value={{ data: shown, slow, photos, askPhoto, command: order }}>{children}</Ctx.Provider> : (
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
