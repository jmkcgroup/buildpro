"use client";

import dynamic from "next/dynamic";

// Recharts loads only in the browser; a skeleton is shown until then.
function Skeleton({ height }: { height: number }) {
  return <div className="animate-pulse rounded-lg bg-surface-muted" style={{ height }} />;
}

export const IssueTrendChart = dynamic(() => import("./report-charts").then((m) => m.IssueTrendChart), {
  ssr: false,
  loading: () => <Skeleton height={200} />,
});

export const CostByProjectChart = dynamic(() => import("./report-charts").then((m) => m.CostByProjectChart), {
  ssr: false,
  loading: () => <Skeleton height={240} />,
});

export const CostChart =dynamic(() => import("./report-charts").then((m) => m.CostChart), {
  ssr: false,
  loading: () => <Skeleton height={220} />,
});
