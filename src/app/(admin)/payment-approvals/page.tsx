import type { Metadata } from "next";
import { AccountsFeed } from "@/components/payments/accounts-feed";
import { PaymentApprovalsView } from "@/components/payments/payment-approvals-view";

export const metadata: Metadata = { title: "Payment Approvals" };

export default function PaymentApprovalsPage() {
  return <AccountsFeed><PaymentApprovalsView /></AccountsFeed>;
}
