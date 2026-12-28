import Link from "next/link";
import type { Dashboard } from "@/data/dashboard";
import { Card, CardTitle } from "@/components/ui/card";

// Sites by stage: a stacked bar on top (whole pipeline), numbered stages below.
export function StagePipeline({ data: { sitesByStage } }: { data: Dashboard }) {
  const total = sitesByStage.reduce((sum, s) => sum + s.sites, 0);

  return (
    <Card>
      <CardTitle
        title="Sites by Construction Stage"
        action={
          <Link href="/sites" className="text-xs font-medium text-primary hover:underline">
            View sites
          </Link>
        }
      />

      {/* Pipeline bar */}
      <div className="flex h-3 gap-1 overflow-hidden rounded-full">
        {sitesByStage.map((s) => (
          <div
            key={s.stage}
            title={`${s.stage}: ${s.sites} sites`}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${total ? (s.sites / total) * 100 : 0}%`, background: s.color }}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        <span className="font-semibold text-foreground">{total}</span> sites moving through 5 stages
      </p>

      {/* Stage rows */}
      <ol className="mt-5 space-y-1">
        {sitesByStage.map((s, i) => {
          const pct = total ? Math.round((s.sites / total) * 100) : 0;
          return (
            <li key={s.stage}>
              <Link
                href="/sites"
                className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-muted"
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                  style={{ background: s.color }}
                >
                  {i + 1}
                </span>
                <span className="w-36 shrink-0 truncate text-sm">{s.stage}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: s.color }} />
                </span>
                <span className="w-16 shrink-0 text-right text-sm">
                  <span className="font-semibold">{s.sites}</span>
                  <span className="ml-1 text-xs text-muted">{pct}%</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
