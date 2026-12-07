import type { Metadata } from "next";
import { StockKeeperView } from "@/components/stock/stock-keeper-view";

export const metadata: Metadata = { title: "Stock Keeper" };

// ?tab=grn&gate=GP-1001 : Gate Pass se seedha GRN form khulta hai
export default async function StockKeeperPage({ searchParams }: { searchParams: Promise<{ tab?: string; gate?: string }> }) {
  const { tab, gate } = await searchParams;
  return <StockKeeperView initialTab={tab} gateId={gate} />;
}
