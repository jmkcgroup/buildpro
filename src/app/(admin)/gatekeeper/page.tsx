import type { Metadata } from "next";
import { GateFeed } from "@/components/gate/gate-feed";
import { GatekeeperView } from "@/components/gate/gatekeeper-view";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Gatekeeper" };

export default function GatekeeperPage() {
  return (
    <>
      <PageHeader title="Gatekeeper" description="Live from the gate: labour, team, visitors and vehicles. View only." />
      <GateFeed><GatekeeperView /></GateFeed>
    </>
  );
}
