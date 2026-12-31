"use client";

// The issue / daily report screen, shown only when the Super Admin allowed it (Masters > Permissions)
import { useEffect, useState } from "react";
import { FlowPanel } from "@/components/flow-panel";

export function GrantedFlow({ role }: { role: string }) {
  const [see, setSee] = useState(false);
  useEffect(() => {
    const check = () => fetch("/api/flow").then((r) => r.json()).then((d) => setSee(!!d.can?.see)).catch(() => {});
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, []);
  return see ? <FlowPanel roles={[role]} /> : null;
}
