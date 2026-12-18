import { redirect } from "next/navigation";

// The Store Keeper works in the Stock Inventory dashboard. ?tab=grn&gate=GP-1001 is passed on (Create GRN from a Gate Pass)
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; gate?: string }> }) {
  const { tab, gate } = await searchParams;
  const q = new URLSearchParams({ ...(tab && { tab }), ...(gate && { gate }) }).toString();
  redirect(`${process.env.NEXT_PUBLIC_STOCK_URL ?? "http://localhost:3010"}/stock-keeper${q ? `?${q}` : ""}`);
}
