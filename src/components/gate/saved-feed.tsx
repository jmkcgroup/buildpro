import { GatekeeperView } from "@/components/gate/gatekeeper-view";
import { SavedGate } from "@/components/gate/gate-feed";
import { getGateData } from "@/lib/gate-data";

// The gate list of the site chosen above, as saved in the backend
export async function SavedFeed({ project }: { project?: string }) {
  let gate;
  try {
    gate = await getGateData(project);
  } catch (e) {
    return <p role="alert" className="rounded-xl border border-border bg-surface px-4 py-10 text-center text-sm text-muted">{e instanceof Error ? e.message : "Could not load gate entries."}</p>;
  }
  return <SavedGate {...gate}><GatekeeperView /></SavedGate>;
}
