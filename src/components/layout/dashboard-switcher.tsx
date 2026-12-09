"use client";

import { ChevronDown } from "lucide-react";
import { appConfig, dashboards } from "@/lib/config";

// Demo: dropdown to switch dashboards. On deploy, each dashboard runs on its own sub-domain (URL from .env).
export function DashboardSwitcher() {
  return (
    <label className="relative flex items-center text-xs text-muted">
      <select
        value={appConfig.dashboardTitle}
        onChange={(e) => { const d = dashboards.find((x) => x.title === e.target.value); if (d) window.location.href = d.url; }}
        className="w-full cursor-pointer appearance-none truncate bg-transparent pr-4 outline-none hover:text-foreground"
      >
        {dashboards.map((d) => <option key={d.title} value={d.title}>{d.title}</option>)}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-0" />
    </label>
  );
}