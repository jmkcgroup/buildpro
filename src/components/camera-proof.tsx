"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, MapPin, RefreshCw } from "lucide-react";

// Photo proof taken live from the camera, with location + date/time. There is deliberately no file input:
// gallery / file uploads are not allowed.
// NOTE: this is a browser-side check only; the backend should stamp its own time and verify the data.
export type PhotoProof = { src: string; lat?: number; lng?: number; accuracy?: number; at?: string };

const MAX_WIDTH = 720;

// Images are kept in IndexedDB (localStorage is only ~5 MB and would fill up).
// The issue itself stores just a small reference: "idb:<id>".
function photoStore<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("camera-proofs", 1);
    open.onupgradeneeded = () => { open.result.createObjectStore("photos"); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("photos", mode);
      const req = run(tx.objectStore("photos"));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}

async function savePhoto(dataUrl: string) {
  const id = crypto.randomUUID();
  await photoStore("readwrite", (s) => s.put(dataUrl, id));
  navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear the photos on its own
  return `idb:${id}`;
}

// Image data of a saved photo, "" if it is not on this device
export async function loadPhoto(src: string) {
  if (!src.startsWith("idb:")) return src;
  return (await photoStore<string | undefined>("readonly", (s) => s.get(src.slice(4)))) ?? "";
}

// undefined = loading, "" = not found
function usePhoto(src: string) {
  const [loaded, setLoaded] = useState<{ src: string; url: string }>();
  useEffect(() => {
    if (!src.startsWith("idb:")) return;
    let live = true;
    loadPhoto(src)
      .then((url) => { if (live) setLoaded({ src, url }); })
      .catch(() => { if (live) setLoaded({ src, url: "" }); });
    return () => { live = false; };
  }, [src]);
  if (!src.startsWith("idb:")) return src;
  return loaded?.src === src ? loaded.url : undefined;
}

const stamp = (at: string) => new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "medium" });
const coords = (p: { lat?: number; lng?: number; accuracy?: number }) => `${p.lat?.toFixed(6)}, ${p.lng?.toFixed(6)}${p.accuracy === undefined ? "" : ` (±${Math.round(p.accuracy)} m)`}`;

export function CameraProof({ value, onChange, label = "Photo proof" }: {
  value: PhotoProof | null; onChange: (p: PhotoProof | null) => void; label?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const watch = useRef<number | null>(null);
  const attempt = useRef(0); // a camera that opens after close / unmount is switched off again
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [pos, setPos] = useState<GeolocationCoordinates | null>(null);
  const [error, setError] = useState("");

  const stop = useCallback(() => {
    attempt.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  function close() {
    stop();
    setOpen(false);
    setReady(false);
    setPos(null);
  }

  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || !navigator.geolocation) {
      return setError("Camera and location need a secure (https) page or localhost.");
    }
    stop();
    const mine = attempt.current;
    setOpen(true);
    watch.current = navigator.geolocation.watchPosition(
      (p) => { setPos(p.coords); setError(""); },
      () => setError("Location not available. Turn on location and allow it for this site."),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (mine !== attempt.current) return s.getTracks().forEach((t) => t.stop());
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        video.current.play().catch(() => {}); // play even if the preview is scrolled out of view
      }
    } catch {
      if (mine !== attempt.current) return;
      close();
      setError("Camera not available. Allow camera permission and try again.");
    }
  }

  async function capture() {
    const v = video.current;
    if (!v || !pos || !v.videoWidth) return;
    const scale = Math.min(1, MAX_WIDTH / v.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    const g = canvas.getContext("2d")!;
    g.drawImage(v, 0, 0, canvas.width, canvas.height);

    const proof = { lat: pos.latitude, lng: pos.longitude, accuracy: pos.accuracy, at: new Date().toISOString() };
    // Date, time and location are burnt into the photo itself
    const size = Math.max(11, Math.round(canvas.width / 38));
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.fillRect(0, canvas.height - size * 3.2, canvas.width, size * 3.2);
    g.fillStyle = "#fff";
    g.font = `${size}px sans-serif`;
    g.fillText(stamp(proof.at), size / 2, canvas.height - size * 1.8);
    g.fillText(coords(proof), size / 2, canvas.height - size * 0.5);

    const image = canvas.toDataURL("image/jpeg", 0.6);
    close();
    try {
      onChange({ src: await savePhoto(image), ...proof });
    } catch {
      setError("Photo could not be saved. Free up device storage and capture again.");
    }
  }

  const btn = "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-50";
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted">{label} <span className="text-danger">* required</span></p>
      {open ? (
        <>
          <video ref={video} autoPlay muted playsInline onPlaying={() => { const mine = attempt.current; setTimeout(() => { if (mine === attempt.current) setReady(true); }, 700); /* first frames can be black */ }} className="max-h-60 w-full rounded-lg bg-black" />
          <p className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> {pos ? coords({ lat: pos.latitude, lng: pos.longitude, accuracy: pos.accuracy }) : "Getting location…"}</p>
          <div className="flex gap-2">
            <button type="button" onClick={capture} disabled={!ready || !pos} className={`${btn} flex-1 bg-primary text-primary-foreground`}><Camera size={16} /> Capture</button>
            <button type="button" onClick={close} className={`${btn} border border-border`}>Cancel</button>
          </div>
        </>
      ) : value ? (
        <>
          <ProofView proof={value} />
          <button type="button" onClick={() => { onChange(null); start(); }} className={`${btn} border border-border`}><RefreshCw size={14} /> Retake</button>
        </>
      ) : (
        <button type="button" onClick={start} className={`${btn} w-full border border-dashed border-primary py-3 text-primary`}><Camera size={16} /> Open camera</button>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

// Saved proof: photo + date/time + location (opens on map)
export function ProofView({ proof, label }: { proof?: PhotoProof; label?: string }) {
  return proof ? <ProofFigure proof={proof} label={label} /> : null;
}

function ProofFigure({ proof, label }: { proof: PhotoProof; label?: string }) {
  const url = usePhoto(proof.src);
  return (
    <figure className="space-y-1">
      {label && <figcaption className="text-xs font-medium text-muted">{label}</figcaption>}
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label ?? "Photo proof"} className="w-full rounded-lg border border-border" />
      ) : (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">{url === "" ? "Photo not found on this device" : "Loading photo…"}</p>
      )}
      {proof.at && <p className="text-xs text-muted">{stamp(proof.at)}</p>}
      {proof.lat !== undefined && proof.lng !== undefined && <a href={`https://www.google.com/maps?q=${proof.lat},${proof.lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline">
        <MapPin size={12} /> {coords(proof)}
      </a>}
    </figure>
  );
}
