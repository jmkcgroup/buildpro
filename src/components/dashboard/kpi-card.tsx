import Link from "next/link";
import { Building2, CircleAlert, Gauge, MapPin, TrendingDown, TrendingUp, TriangleAlert } from "lucide-react";
import type { Kpi, KpiIcon } from "@/types";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils";

const icons: Record<KpiIcon, typeof Building2> = {
  projects: Building2,
  sites: MapPin,
  progress: Gauge,
  issues: CircleAlert,
  critical: TriangleAlert,
};

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = icons[kpi.icon];
  const TrendIcon = kpi.trend.direction === "up" ? TrendingUp : TrendingDown;
  const trendColor = kpi.trend.good ? "text-success" : "text-danger";

  return (
    <Link
      href={kpi.href}
      className={cn(
        "group flex flex-col rounded-2xl border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg",
        kpi.highlight ? "border-danger/30 bg-danger/5" : "border-border",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg",
            kpi.highlight ? "bg-danger/10 text-danger" : "bg-primary-soft text-primary",
          )}
        >
          <Icon size={16} />
        </span>
        <span className="text-sm text-muted">{kpi.label}</span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-3xl font-semibold tracking-tight">{kpi.value}</span>
        {kpi.history.length > 1 && <Sparkline data={kpi.history} className={cn("h-8 w-20", kpi.highlight ? "text-danger" : "text-primary")} />}
      </div>

      <div className={cn("mt-2 flex items-center gap-1 text-xs font-medium", trendColor)}>
        <TrendIcon size={14} />
        <span>{kpi.trend.text}</span>
      </div>
    </Link>
  );
}
