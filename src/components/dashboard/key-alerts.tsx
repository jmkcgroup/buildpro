import Link from "next/link";
import { ArrowRight, ClipboardCheck, DoorOpen, Handshake, HardHat, TriangleAlert, UserRoundX } from "lucide-react";
import type { Dashboard } from "@/data/dashboard";
import type { KeyAlert } from "@/types";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const icons: Record<KeyAlert["icon"], typeof TriangleAlert> = {
  critical: TriangleAlert,
  checklist: ClipboardCheck,
  contractor: Handshake,
  worker: UserRoundX,
};

const severityStyle: Record<KeyAlert["severity"], string> = {
  danger: "bg-danger/10 text-danger",
  warning: "bg-warning/10 text-warning",
  info: "bg-info/10 text-info",
};

export function KeyAlerts({ data: { keyAlerts, todayOnSite } }: { data: Dashboard }) {
  return (
    <Card className="flex flex-col">
      <CardTitle
        title="Key Alerts"
        action={
          <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
            {keyAlerts.filter((a) => a.count > 0).length} need action
          </span>
        }
      />

      <ul className="flex-1 space-y-1">
        {keyAlerts.map((a) => {
          const Icon = icons[a.icon];
          return (
            <li key={a.id}>
              <Link href={a.href} className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface-muted">
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", severityStyle[a.severity])}>
                  <Icon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold leading-tight">{a.count}</span>
                  <span className="block truncate text-xs text-muted">{a.text}</span>
                </span>
                <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Today on site */}
      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
        <div className="flex items-center gap-2">
          <HardHat size={16} className="text-primary" />
          <div>
            <p className="text-sm font-semibold">{todayOnSite.workers.toLocaleString("en-IN")}</p>
            <p className="text-[11px] text-muted">Workers on-site</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DoorOpen size={16} className="text-primary" />
          <div>
            <p className="text-sm font-semibold">{todayOnSite.gateEntries.toLocaleString("en-IN")}</p>
            <p className="text-[11px] text-muted">Gate entries today</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
