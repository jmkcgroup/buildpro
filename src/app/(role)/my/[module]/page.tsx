import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import { getConfig, read } from "@/lib/builder";
import type { Item } from "@/lib/builder-types";

type List = { data: Item[]; meta: { page: number; pageCount: number; total: number } };
const input = "h-9 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

export default async function Page({ params, searchParams }: { params: Promise<{ module: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { module: key } = await params;
  const { q = "", sort = "", dir = "", page = "1" } = await searchParams;
  const mod = (await getConfig())?.modules.find((m) => m.key === key);
  if (!mod) return <Card><p className="py-8 text-center text-sm text-muted">You do not have access to this module.</p></Card>;

  const columns = mod.fields.filter((f) => f.showInList);
  const query = new URLSearchParams({ ...(q && { q }), ...(columns.some((c) => c.key === sort) && { sort, dir }) });
  const list = await read<List>(`/dashboard/m/${key}?${query}&page=${encodeURIComponent(page)}`);
  const href = (change: Record<string, string>) => `?${new URLSearchParams({ q, sort, dir, ...change })}`;

  return (
    <>
      <PageHeader
        title={mod.name}
        description={`${list?.meta.total ?? 0} records`}
        actions={
          <>
            {mod.actions.includes("export") && <a className={buttonStyles("outline")} href={`/files?export=1&module=${key}&${query}`}>Export</a>}
            {mod.actions.includes("create") && <Link className={buttonStyles("primary")} href={`/my/${key}/new`}>+ Add</Link>}
          </>
        }
      />
      <Card>
        <form className="mb-3 flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search…" aria-label="Search" className={`${input} min-w-0 flex-1`} />
          <button className={buttonStyles("outline")}>Search</button>
        </form>
        {!list?.data.length ? (
          <p className="py-8 text-center text-sm text-muted">No records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  {columns.map((c) => <th key={c.key} className="py-2 pr-4"><Link href={href({ sort: c.key, dir: sort === c.key && dir !== "desc" ? "desc" : "asc", page: "1" })}>{c.label}</Link></th>)}
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.data.map((row) => (
                  <tr key={row.id}>
                    {columns.map((c) => <td key={c.key} className="max-w-60 truncate py-2.5 pr-4">{c.type === "currency" && row.labels[c.key] ? "₹ " : ""}{row.labels[c.key] || "—"}</td>)}
                    <td className="text-right"><Link className="font-medium text-primary" href={`/my/${key}/${row.id}`}>Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list && list.meta.pageCount > 1 && (
          <div className="mt-4 flex items-center justify-end gap-3 text-sm">
            {list.meta.page > 1 && <Link href={href({ page: String(list.meta.page - 1) })}>Previous</Link>}
            <span className="text-muted">Page {list.meta.page} of {list.meta.pageCount}</span>
            {list.meta.page < list.meta.pageCount && <Link href={href({ page: String(list.meta.page + 1) })}>Next</Link>}
          </div>
        )}
      </Card>
    </>
  );
}
