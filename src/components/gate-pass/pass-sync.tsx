"use client";

// Keeps the Gate Pass list of this browser and the backend the same. Sample passes are never sent.
import { useEffect, useState } from "react";
import { pullPasses, pushPass } from "@/lib/pass-actions";
import { gatePasses as samples, type GatePass } from "@/data/gate-pass";

const KEY = "site-gate-passes";
const SYNC = "site-pass-sync";

async function sync(): Promise<string> {
  const sent: Record<string, string> = JSON.parse(localStorage.getItem(SYNC) ?? "{}");
  const read = (): GatePass[] => JSON.parse(localStorage.getItem(KEY) ?? "null") ?? samples;
  const seeds = new Set(samples.map((p) => p.id));
  let error = "";
  for (const p of read()) {
    const signature = JSON.stringify(p);
    if (seeds.has(p.id) || sent[p.id] === signature) continue;
    const failed = await pushPass(p);
    if (failed) { error = failed; continue; }
    sent[p.id] = signature;
    localStorage.setItem(SYNC, JSON.stringify(sent));
  }
  const got = await pullPasses();
  if (!got.rows) return got.error ?? "Could not load.";
  let list = read();
  let changed = false;
  for (const row of got.rows) {
    const old = list.find((p) => p.id === row.id);
    if (old && !seeds.has(old.id) && sent[old.id] !== JSON.stringify(old)) continue; // not sent yet
    const next = { ...old, ...row };
    sent[row.id] = JSON.stringify(next);
    if (JSON.stringify(old) === sent[row.id]) continue;
    list = old ? list.map((p) => (p === old ? next : p)) : [next, ...list];
    changed = true;
  }
  localStorage.setItem(SYNC, JSON.stringify(sent));
  if (changed) {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event("stock-saved"));
  }
  return error;
}

// Syncs on open and every 5 seconds
export function PassSync() {
  const [error, setError] = useState("");
  useEffect(() => {
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      setError(await sync().catch(() => "Could not reach the server."));
      busy = false;
    };
    run();
    const timer = setInterval(run, 5000);
    return () => clearInterval(timer);
  }, []);
  return error ? <p role="alert" className="fixed inset-x-0 bottom-0 z-[200] bg-danger px-4 py-2 text-center text-sm text-white print:hidden">Saved in this browser, not yet in the backend: {error}</p> : null;
}
