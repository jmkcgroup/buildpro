import type { Metadata } from "next";
import { AllocationView } from "@/components/stock/allocation-view";

export const metadata: Metadata = { title: "Stock Allocation" };

export default function StockAllocationPage() {
  return <AllocationView />;
}
