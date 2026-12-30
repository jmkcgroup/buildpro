"use client";

// Gate passes of the Gate Pass page: read from the backend, and shown as saved only once it has them
import { useCallback, useEffect, useState } from "react";
import { pullPasses, pushPass } from "./pass-actions";
import type { GatePass } from "@/data/gate-pass";

export function usePasses() {
  const [passes, setPasses] = useState<GatePass[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    pullPasses()
      .then((got) => { if (got.rows) setPasses(got.rows); setError(got.error ?? ""); })
      .catch(() => setError("Could not reach the server."));
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    window.addEventListener("passes-saved", load);
    return () => { clearInterval(timer); window.removeEventListener("passes-saved", load); };
  }, [load]);
  // returns an error text or ""
  const savePass = async (p: GatePass) => {
    const failed = await pushPass(p).catch(() => "Could not reach the server.");
    if (!failed) window.dispatchEvent(new Event("passes-saved"));
    return failed;
  };
  return { passes, error, savePass };
}
