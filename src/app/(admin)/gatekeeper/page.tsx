import type { Metadata } from "next";
import { GateLists } from "@/components/gate/gate-lists";
import { SavedFeed } from "@/components/gate/saved-feed";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Gatekeeper" };

export default async function GatekeeperPage({ searchParams }: PageProps<"/gatekeeper">) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  return (
    <>
      <PageHeader title="Gatekeeper" description="Expected visitors, blocked people and live gate entries." />
      <GateLists project={one(q.project)} day={one(q.day)} error={one(q.error)} />
      <SavedFeed project={one(q.project)} />
    </>
  );
}
