// What the site team saved for this site. Shown only when there is something.
import { Card, CardTitle } from "@/components/ui/card";
import { send } from "@/lib/strapi";

/* eslint-disable @typescript-eslint/no-explicit-any */
const latest = (path: string, slug: string): Promise<any[]> =>
  send("GET", `/${path}?filters[project][slug][$eq]=${encodeURIComponent(slug)}&sort=createdAt:desc&pagination[pageSize]=5`).then((r) => r.data).catch(() => []);

export async function SiteRecords({ slug }: { slug: string }) {
  const [talks, labour, stages, workers] = await Promise.all([
    latest("toolbox-talks", slug), latest("labour-allotments", slug), latest("stage-submissions", slug),
    send("GET", `/workers?filters[project][slug][$eq]=${encodeURIComponent(slug)}&pagination[pageSize]=100`).then((r) => r.data as any[]).catch(() => []),
  ]);
  const names = new Map(workers.map((w) => [w.code, w.name]));
  const cards = [
    { title: "Toolbox talks", rows: talks.map((t) => ({ id: t.documentId, main: t.talk || "Safety check", side: `${t.day} · ${t.headcount ?? 0} present` })) },
    { title: "Labour allotment", rows: labour.map((l) => ({ id: l.documentId, main: `${names.get(l.workerCode) ?? l.workerCode}: ${l.step || "Not allotted"}`, side: l.day })) },
    { title: "Stages sent by contractors", rows: stages.map((s) => ({ id: s.documentId, main: s.stageName, side: s.submittedOn })) },
  ].filter((c) => c.rows.length);
  if (!cards.length) return null;
  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-3">
      {cards.map((c) => (
        <Card key={c.title}>
          <CardTitle title={c.title} />
          <ul className="divide-y divide-border text-sm">
            {c.rows.map((r) => (
              <li key={r.id} className="py-2">
                <p className="font-medium">{r.main}</p>
                <p className="text-xs text-muted">{r.side}</p>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
