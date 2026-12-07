import type { Metadata } from "next";
import { RequestBoard } from "@/components/stock/request-board";

export const metadata: Metadata = { title: "Stock Requests" };

export default function StockRequestsPage() {
  return <RequestBoard />;
}
