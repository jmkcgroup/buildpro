import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { RecordForm } from "@/components/builder/record-form";
import { getConfig, read } from "@/lib/builder";
import type { Item } from "@/lib/builder-types";

export default async function Page({ params }: { params: Promise<{ module: string; id: string }> }) {
  const { module: key, id } = await params;
  const config = await getConfig();
  const mod = config?.modules.find((m) => m.key === key);
  const isNew = id === "new";
  const item = mod && !isNew ? (await read<{ data: Item }>(`/dashboard/m/${key}/${encodeURIComponent(id)}`))?.data : null;
  if (!config || !mod || (isNew ? !mod.actions.includes("create") : !item)) {
    return <Card><p className="py-8 text-center text-sm text-muted">Not found, or you do not have access.</p></Card>;
  }
  const relations = Object.fromEntries(
    await Promise.all(
      mod.fields.filter((f) => f.type === "relation" && f.access === "edit").map(async (f) => [f.key, (await read<{ data: { id: string; label: string }[] }>(`/dashboard/options/${key}/${f.key}`))?.data ?? []] as const),
    ),
  );
  return (
    <>
      <PageHeader title={isNew ? `New ${mod.name}` : mod.name} />
      <RecordForm module={mod} item={item ?? null} sites={config.sites} relations={relations} />
    </>
  );
}
