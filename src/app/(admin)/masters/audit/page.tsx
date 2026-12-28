import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { read } from "@/lib/builder";

export const metadata: Metadata = { title: "Audit Log" };

type Entry = { id: number; at: string; actor: string; action: string; target: string; before: unknown; after: unknown };

export default async function Page() {
  const log = (await read<{ data: Entry[] }>("/builder/audit"))?.data ?? [];
  return (
    <>
      <PageHeader title="Audit Log" description="Last 200 changes to modules, fields, roles, permissions and users." />
      <Card>
        {log.length === 0 && <p className="py-8 text-center text-sm text-muted">No changes yet.</p>}
        <div className="divide-y divide-border">
          {log.map((l) => (
            <details key={l.id} className="py-2.5 text-sm">
              <summary className="cursor-pointer">
                <span className="font-medium">{l.actor}</span> · {l.action} · {l.target}
                <span className="ml-2 text-xs text-muted">{new Date(l.at).toLocaleString("en-IN")}</span>
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-surface-muted p-3 text-xs">{JSON.stringify({ before: l.before, after: l.after }, null, 2)}</pre>
            </details>
          ))}
        </div>
      </Card>
    </>
  );
}
