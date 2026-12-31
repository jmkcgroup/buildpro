"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { stageTint } from "@/lib/stages";

// Issue status chain + contractor daily progress, same data in every dashboard (/api/flow).
const STEPS = ["Contractor", "Supervisor", "Quality / Safety"];
export const STAGES: Record<string, string[]> = {
  RCC: ["Excavation & footing", "Columns", "Beams", "Slabs", "Curing"],
  "Floor Finishing": ["Screeding", "Tiling", "Grouting & levelling", "Skirting", "Polishing"],
  Electricals: ["Conduit laying", "Wiring", "DB installation", "Earthing", "Testing"],
  "Interior & Services": ["Plumbing", "False ceiling", "Painting", "Fixtures", "Fire safety"],
  Handover: ["Snag list", "Final cleaning", "Documentation & NOC", "Client walkthrough", "Key handover"],
};

export type Proof = { src: string; type: "image" | "video"; lat: number; lng: number; at: string };
type Entry = { id: string; role: string; action: string; remark: string; at: string; proof: Proof };
export type Issue = { id: string; title: string; site: string; stage: string; source: string; step: number; resolved: boolean; pending?: string; history: Entry[] };
export type Daily = Entry & { site: string; stage: string; activity: string; percent?: number } & { report?: string; edits?: { by: string; role: string }[] };

const when = (at: string) => new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const input = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm";
const btn = "rounded-lg border border-border px-3 py-1.5 text-sm font-medium disabled:opacity-40";
const main = "rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-40";

export const issueState = (i: Issue) => (i.resolved ? "Resolved" : i.pending ? "Pending" : "Open");
export const issueTone = { Resolved: "bg-success/10 text-success", Pending: "bg-warning/10 text-warning", Open: "bg-danger/10 text-danger" };
const FILTERS = ["All", "Open", "Pending", "Resolved"] as const;

// Live camera only (no gallery): photo, or video up to 10 seconds, with location + date/time
export function Capture({ value, onChange }: { value: Proof | null; onChange: (p: Proof | null) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!stream) return;
    if (video.current) video.current.srcObject = stream;
    return () => stream.getTracks().forEach((t) => t.stop());
  }, [stream]);

  async function start() {
    setError("");
    onChange(null);
    try {
      navigator.geolocation.getCurrentPosition(
        (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => setError("Allow location to continue."),
        { enableHighAccuracy: true },
      );
      setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: 640 } }));
    } catch {
      setError("Allow camera to continue (needs localhost or https).");
    }
  }

  function done(src: string, type: Proof["type"]) {
    if (pos) onChange({ src, type, ...pos, at: new Date().toISOString() });
    setStream(null);
    setRec(null);
  }

  function photo() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    done(c.toDataURL("image/jpeg", 0.6), "image");
  }

  function record() {
    if (rec) return rec.stop();
    const r = new MediaRecorder(stream!, { videoBitsPerSecond: 400000 });
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result as string, "video");
      reader.readAsDataURL(new Blob(chunks, { type: r.mimeType.split(";")[0] }));
    };
    r.start();
    setRec(r);
    setTimeout(() => { if (r.state === "recording") r.stop(); }, 10000);
  }

  return (
    <div className="space-y-2">
      {stream ? (
        <>
          <video ref={video} autoPlay muted playsInline className="max-h-56 w-full rounded-lg bg-black" />
          <div className="flex gap-2">
            <button type="button" className={main} disabled={!pos || !!rec} onClick={photo}>Take photo</button>
            <button type="button" className={btn} disabled={!pos} onClick={record}>{rec ? "Stop video" : "Record video (10s)"}</button>
          </div>
          {!pos && <p className="text-xs text-muted">Getting location…</p>}
        </>
      ) : (
        <button type="button" className={`${btn} w-full border-dashed border-primary text-primary`} onClick={start}>
          {value ? "✓ Proof captured - retake" : "Open camera (photo / video required)"}
        </button>
      )}
      {value?.src && (value.type === "video"
        ? <video src={value.src} controls className="max-h-40 rounded-lg border border-border" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={value.src} alt="Captured proof" className="max-h-40 rounded-lg border border-border" />)}
      {value && <p className="text-xs text-muted">{when(value.at)} · {value.lat.toFixed(5)}, {value.lng.toFixed(5)}</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function Item({ e, title }: { e: Entry; title: string }) {
  const url = `/api/flow?media=${e.id}`;
  return (
    <li className="space-y-1 border-l-2 border-border pl-3 text-xs">
      <p className="font-semibold">{title}</p>
      {e.remark && <p>{e.remark}</p>}
      <p className="text-muted">{when(e.proof.at)} · <a className="text-primary underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${e.proof.lat},${e.proof.lng}`}>{e.proof.lat.toFixed(5)}, {e.proof.lng.toFixed(5)}</a></p>
      {e.proof.type === "video"
        ? <video src={url} controls preload="metadata" className="max-h-40 rounded-lg" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={url} alt={title} loading="lazy" className="max-h-40 rounded-lg" />}
    </li>
  );
}

// inline: only the issues, as part of a page. site: only that site's issues
export function FlowPanel({ roles, inline, site }: { roles: string[]; inline?: boolean; site?: string }) {
  const [open, setOpen] = useState(!!inline);
  const [tab, setTab] = useState<"issues" | "daily">("issues");
  const [data, setData] = useState<{ issues: Issue[]; daily: Daily[]; sites?: string[]; can?: { raise: boolean; dailyAdd: boolean; dailyEdit: boolean } }>({ issues: [], daily: [] });
  const [role, setRole] = useState(roles[0]);
  const [sel, setSel] = useState("");
  const [form, setForm] = useState({ title: "", site: "", stage: "RCC", activity: "", percent: "", remark: "" });
  const [proof, setProof] = useState<Proof | null>(null);
  const [msg, setMsg] = useState("");
  const [choice, setChoice] = useState("");
  const [editing, setEditing] = useState<{ report: string; percent: string; remark: string } | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const sites = data.sites ?? []; // this login's sites, sent by the backend
  // the same number on a retry, so the backend saves it once
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  const load = useCallback(() => {
    fetch("/api/flow").then((r) => r.json()).then(setData).catch(() => {});
  }, []);
  useEffect(() => {
    if (!open) return;
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [open, load]);

  const reset = () => { setProof(null); setMsg(""); setChoice(""); setForm((f) => ({ ...f, title: "", activity: "", percent: "", remark: "" })); };
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value }) });

  async function send(body: object) {
    const res = await fetch("/api/flow", { method: "POST", body: JSON.stringify({ ...form, site: form.site || (sites.length === 1 ? sites[0] : ""), role, proof, requestId, ...body }) }).catch(() => null);
    if (!res) { setMsg("Not saved: could not reach the server. Press the button again to try again."); return false; }
    if (!res.ok) { setMsg((await res.json().catch(() => null))?.error ?? "Could not save."); return false; }
    reset();
    setRequestId(crypto.randomUUID());
    load();
    window.dispatchEvent(new Event("flow-saved"));
    return true;
  }

  // a correction needs no new photo; the earlier words are kept by the backend
  async function saveEdit() {
    if (editing && (await send({ kind: "daily-edit", ...editing }))) setEditing(null);
  }

  const siteStage = (
    <div className="grid grid-cols-2 gap-2">
      <select className={input} {...field("site")}>{sites.length !== 1 && <option value="">Select site</option>}{sites.map((s) => <option key={s}>{s}</option>)}</select>
      <select className={input} value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value, activity: "" })}>{Object.keys(STAGES).map((s) => <option key={s}>{s}</option>)}</select>
    </div>
  );
  const issues = site ? data.issues.filter((i) => i.site.startsWith(site)) : data.issues;
  const issue = issues.find((i) => i.id === sel);
  const myTurn = issue && !issue.resolved && (issue.step < 2
    ? role === STEPS[issue.step]
    : role === issue.source || (!/Quality|Safety/.test(issue.source) && /Quality|Safety/.test(role)));
  const canReopen = !!issue?.resolved && (role === issue.source || /Quality|Safety|Project Manager|Super Admin/.test(role));

  // Status options the current role can pick for the open issue
  const options = !issue ? [] : issue.resolved
    ? (canReopen ? [{ action: "Reopen", label: "Reopen - problem is back", remark: true }] : [])
    : [
        ...(myTurn && issue.step === 0 ? [
          ...(issue.history.some((h) => h.action === "Work started") ? [] : [{ action: "Work started", label: "Start work", remark: false }]),
          { action: "Update", label: "In progress - work update", remark: false },
        ] : []),
        ...(myTurn ? [{
          action: issue.step === 0 ? "Work done" : issue.step === 2 ? "Final resolved" : "Approved",
          label: issue.step === 0 ? "Completely resolved - send to Supervisor" : issue.step === 2 ? "Approve and close issue" : "Approve - resolved properly",
          remark: false,
        }] : []),
        { action: "Pending", label: "Pending - not resolved yet", remark: true },
        ...(myTurn && issue.step > 0 ? [{ action: "Rejected", label: "Not resolved - send back to Contractor", remark: true }] : []),
        ...(myTurn && issue.step === 0 ? [] : [{ action: "Update", label: "Progress note only", remark: false }]),
      ];
  const picked = options.find((o) => o.action === choice) ?? options[0];

  if (!open) {
    return <button onClick={() => setOpen(true)} className={`${main} fixed bottom-4 right-4 z-40 shadow-lg`}>Issue status & daily updates</button>;
  }
  return (
    <div className={inline ? "mb-6" : "fixed inset-0 z-50 flex justify-end bg-black/40"}>
      <div className={inline ? "space-y-3 rounded-2xl border border-border bg-surface p-4 text-sm" : "h-full w-full max-w-lg space-y-3 overflow-y-auto bg-surface p-4 text-sm"}>
        {inline ? <p className="font-semibold">Site issues - live status</p> : <div className="flex items-center gap-2">
          <button className={tab === "issues" ? main : btn} onClick={() => { setTab("issues"); reset(); }}>Issues</button>
          <button className={tab === "daily" ? main : btn} onClick={() => { setTab("daily"); reset(); }}>Daily progress</button>
          <button className={`${btn} ml-auto`} onClick={() => { setOpen(false); reset(); setSel(""); }}>Close</button>
        </div>}
        {roles.length > 1
          ? <select className={input} value={role} onChange={(e) => { setRole(e.target.value); reset(); }}>{roles.map((r) => <option key={r}>{r}</option>)}</select>
          : <p className="text-xs text-muted">You are: {role}</p>}
        {msg && <p className="text-xs text-danger">{msg}</p>}

        {tab === "daily" ? (
          <>
            {siteStage}
            {data.can?.dailyAdd && (
              <div className="space-y-2 rounded-lg border border-border p-3">
                <p className="font-semibold">Today&apos;s work update · {form.stage}</p>
                <select aria-label="Step" className={input} {...field("activity")}>
                  <option value="">Select step</option>
                  {STAGES[form.stage].map((s) => <option key={s}>{s}</option>)}
                </select>
                <input className={input} type="number" min={0} max={100} placeholder="Work done %" {...field("percent")} />
                <input className={input} placeholder="Remark" {...field("remark")} />
                <Capture value={proof} onChange={setProof} />
                <button className={main} disabled={!proof || !form.activity || !form.percent} onClick={() => send({ kind: "daily", action: "Daily" })}>Post update</button>
              </div>
            )}
            <p className="font-semibold">All stages & steps - full history</p>
            {Object.entries(STAGES).map(([stage, steps]) => {
              const list = data.daily.filter((d) => d.site === (form.site || (sites.length === 1 ? sites[0] : "")) && d.stage === stage);
              return (
                <details key={stage} className="rounded-lg border border-border p-3">
                  <summary className="cursor-pointer font-semibold">{stage} <span className="text-xs font-normal text-muted">({list.length} updates)</span></summary>
                  <div className="mt-2 space-y-2">
                    {[...new Set([...steps, ...list.map((d) => d.activity)])].map((step) => {
                      const history = list.filter((d) => d.activity === step); // newest first
                      return (
                        <details key={step} className="rounded-lg bg-surface-muted p-2">
                          <summary className="cursor-pointer">{step} <span className="text-xs text-muted">· {history.length ? `${history.some((d) => d.percent != null) ? `${history.find((d) => d.percent != null)!.percent}% done · ` : ""}${history.length} updates` : "no update yet"}</span></summary>
                          {/* media is loaded only when the step is opened (images lazy, video metadata) */}
                          <ul className="mt-2 space-y-3">{history.map((d) => (
                            <Fragment key={d.id}>
                              <Item e={d} title={d.percent == null ? `${d.role} - ${d.action}` : `${d.percent}% done - ${d.role}`} />
                              {d.edits?.length ? <li className="text-[11px] text-muted">Edited by {d.edits.at(-1)!.by} ({d.edits.at(-1)!.role})</li> : null}
                              {data.can?.dailyEdit && d.report && !["Verified", "Approved", "Not OK"].includes(d.action) && (editing?.report === d.report ? (
                                <li className="space-y-2 rounded-lg border border-border bg-surface p-3">
                                  <label className="block text-xs font-semibold">Work done %
                                    <input className={`${input} mt-1 font-normal`} type="number" min={0} max={100} value={editing.percent} onChange={(e) => setEditing({ ...editing, percent: e.target.value })} />
                                  </label>
                                  <label className="block text-xs font-semibold">Remark
                                    <input className={`${input} mt-1 font-normal`} value={editing.remark} onChange={(e) => setEditing({ ...editing, remark: e.target.value })} />
                                  </label>
                                  {msg && <p className="text-xs text-danger">{msg}</p>}
                                  <div className="flex gap-2">
                                    <button type="button" className={main} onClick={saveEdit}>Save</button>
                                    <button type="button" className={btn} onClick={() => { setEditing(null); setMsg(""); }}>Cancel</button>
                                  </div>
                                </li>
                              ) : <li><button className={btn} onClick={() => { setMsg(""); setEditing({ report: d.report!, percent: String(d.percent ?? ""), remark: d.remark }); }}>Edit report</button></li>)}
                            </Fragment>
                          ))}</ul>
                        </details>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </>
        ) : issue ? (
          <>
            <button className={btn} onClick={() => { setSel(""); reset(); }}>← All issues</button>
            <div className="rounded-lg p-3" style={stageTint(issue.stage)}>
              <p className="font-semibold">{issue.id} · {issue.title}</p>
              <p className="text-xs text-muted">{issue.site} · {issue.stage} · raised by {issue.source}</p>
            </div>
            <ol className="flex flex-wrap gap-1">
              {STEPS.map((s, k) => (
                <li key={s} className={`rounded-full px-2 py-0.5 text-[11px] ${issue.resolved || k < issue.step ? "bg-success text-white" : k === issue.step ? "bg-warning text-white" : "bg-surface-muted text-muted"}`}>{s}</li>
              ))}
            </ol>
            <p className="font-medium">{issue.resolved ? "✓ Approved and closed" : `Waiting for: ${STEPS[issue.step]}`}</p>
            {!issue.resolved && issue.pending && <p className="rounded-lg bg-warning/10 p-2 text-xs text-warning"><b>Pending:</b> {issue.pending}</p>}
            <ul className="space-y-3">{issue.history.map((h) => <Item key={h.id} e={h} title={`${h.role} - ${h.action}`} />)}</ul>
            {picked && role !== "Super Admin" && (
              <div className="space-y-2 rounded-lg border border-border p-3">
                <label className="block text-xs font-semibold">Update status
                  <select className={`${input} mt-1 font-normal`} value={picked.action} onChange={(e) => { setChoice(e.target.value); setMsg(""); }}>
                    {options.map((o) => <option key={o.action} value={o.action}>{o.label}</option>)}
                  </select>
                </label>
                <input className={input} placeholder={picked.remark ? "Reason (required)" : "Remark"} {...field("remark")} />
                <Capture value={proof} onChange={setProof} />
                <button className={main} disabled={!proof || (picked.remark && !form.remark.trim())} onClick={() => send({ id: issue.id, action: picked.action })}>Save status</button>
              </div>
            )}
          </>
        ) : (
          <>
            {data.can?.raise && !site && (
              <details className="rounded-lg border border-border p-3">
                <summary className="cursor-pointer font-semibold">Raise issue</summary>
                <div className="mt-2 space-y-2">
                  <input className={input} placeholder="Issue title" {...field("title")} />
                  {siteStage}
                  <Capture value={proof} onChange={setProof} />
                  <button className={main} disabled={!proof || !form.title.trim()} onClick={() => send({ kind: "raise", action: "Raised" })}>Raise</button>
                </div>
              </details>
            )}
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button key={f} className={filter === f ? main : btn} onClick={() => setFilter(f)}>
                  {f} {issues.filter((i) => f === "All" || issueState(i) === f).length}
                </button>
              ))}
            </div>
            {issues.filter((i) => filter === "All" || issueState(i) === filter).map((i) => (
              <button key={i.id} className="block w-full rounded-lg border border-border p-3 text-left" style={stageTint(i.stage)} onClick={() => { setSel(i.id); reset(); }}>
                <p className="flex items-start justify-between gap-2 font-medium">{i.id} · {i.title}<span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${issueTone[issueState(i)]}`}>{issueState(i)}</span></p>
                <p className="text-xs text-muted">{i.site} · {i.resolved ? "✓ Closed" : `Waiting for ${STEPS[i.step]}${i.step === 0 && i.history.some((h) => h.action === "Work started") ? " (work in progress)" : ""}`}</p>
              </button>
            ))}
            {!issues.length && <p className="text-muted">No issues yet.</p>}
          </>
        )}
      </div>
    </div>
  );
}
