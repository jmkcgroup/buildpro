import type { Metadata } from "next";
import { GateFeed } from "@/components/gate/gate-feed";
import { StockKeeperView } from "@/components/stock/stock-keeper-view";

export const metadata: Metadata = { title: "Store Keeper" };

// ?tab=grn&gate=GP-1001 : opens the GRN form directly from a Gate Pass
export default async function StockKeeperPage({ searchParams }: { searchParams: Promise<{ tab?: string; gate?: string }> }) {
  const { tab, gate } = await searchParams;
  return <GateFeed background><StockKeeperView initialTab={tab} gateId={gate} /></GateFeed>;
}
