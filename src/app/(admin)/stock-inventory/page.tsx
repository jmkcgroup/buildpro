import type { Metadata } from "next";
import { InventoryFeed } from "@/components/stock/inventory-feed";
import { InventoryView } from "@/components/stock/inventory-view";

export const metadata: Metadata = { title: "Stock Inventory" };

export default function StockInventoryPage() {
  return <InventoryFeed><InventoryView /></InventoryFeed>;
}
