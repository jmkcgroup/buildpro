"use client";

import { PreviewFileInput } from "@/components/ui/file-preview";
import { useEffect, useState } from "react";
import { allotRoles, sendDoc } from "@/lib/allot";
import { DOCS_API, type AllottedDoc } from "@/components/role-documents";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/projects/site-plan-sections";
import { useSites } from "@/lib/use-sites";

const roleName = (id: string) => allotRoles.find((r) => r[0] === id)?.[1] ?? id;

export function ManageDocs() {
  const sites = useSites();
  const [docs, setDocs] = useState<AllottedDoc[]>([]);
  const [error, setError] = useState("");
  const load = () => fetch(DOCS_API, { cache: "no-store" }).then((r) => r.json()).then(setDocs).catch(() => setError("Could not load documents."));
  useEffect(() => { load(); }, []);

  async function send(e: React.FormEvent<HTMLFormElement>, id?: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const { file, ...data } = Object.fromEntries(new FormData(form)) as unknown as Record<string, string> & { file: File };
    const failed = await sendDoc(id ? { ...data, id } : data, file);
    setError(failed);
    if (!failed) { form.reset(); load(); }
  }

  const file = <PreviewFileInput name="file" required accept=".pdf,.dwg,.dxf,image/*" className="text-sm" />;

  return (
    <div className="mb-6 space-y-4">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Card>
        <CardTitle title="Allot a new document / drawing" />
        <form onSubmit={(e) => send(e)} className="grid gap-3 sm:grid-cols-2">
          <input name="site" list="sites" required placeholder="Site" aria-label="Site" className={inputClass} />
          <datalist id="sites">{[...new Set([...sites.map((p) => p.name), ...docs.map((d) => d.site)])].map((n) => <option key={n} value={n} />)}</datalist>
          <select name="role" required aria-label="Role" defaultValue="" className={inputClass}>
            <option value="" disabled>Allot to role…</option>
            {allotRoles.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <input name="title" required placeholder="Title, e.g. Floor plan - Block A" aria-label="Title" className={inputClass} />
          <input name="note" placeholder="What to get done" aria-label="What to get done" className={inputClass} />
          {file}
          <button type="submit" className={buttonStyles("primary")}>Allot</button>
        </form>
      </Card>
      <Card>
        <CardTitle title="Allotted documents (upload a change here)" />
        {!docs.length && <p className="text-sm text-muted">Nothing allotted yet.</p>}
        <ul className="divide-y divide-border">
          {docs.map((d) => (
            <li key={d.id} className="py-3 text-sm">
              <p className="font-medium">{d.title}</p>
              <p className="text-xs text-muted">{d.site} · {roleName(d.role)} · Rev {d.rev} · <a href={`${DOCS_API}?file=${d.id}&rev=${d.rev}`} target="_blank" rel="noreferrer" className="text-primary underline">{d.fileName}</a></p>
              <form onSubmit={(e) => send(e, d.id)} className="mt-2 flex flex-wrap items-center gap-2">
                <input name="change" required placeholder="What changed?" aria-label="What changed" className={`${inputClass} max-w-xs`} />
                {file}
                <button type="submit" className={buttonStyles("outline")}>Send update</button>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
