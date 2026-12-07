import type { Metadata } from "next";
import { AccountantView } from "@/components/stock/accountant-view";

export const metadata: Metadata = { title: "Accountant" };

export default function AccountantPage() {
  return <AccountantView />;
}
