import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getConfig, read } from "@/lib/builder";

export default async function Home() {
  const config = await getConfig();
  const cards = await Promise.all(
    (config?.modules ?? []).map(async (m) => ({ ...m, total: (await read<{ meta: { total: number } }>(`/dashboard/m/${m.key}`))?.meta.total ?? 0 })),
  );
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome, ${config?.user.fullName}`} />
      {cards.length === 0 ? (
        <Card><p className="py-8 text-center text-sm text-muted">You do not have access to any module yet. Ask the Super Admin.</p></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((m) => (
            <Link key={m.key} href={`/my/${m.key}`}>
              <Card>
                <p className="text-sm text-muted">{m.name}</p>
                <p className="mt-1 text-2xl font-semibold">{m.total}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
