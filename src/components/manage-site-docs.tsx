"use client";

import { PreviewFileInput } from "@/components/ui/file-preview";
import { useEffect, useState } from "react";
import { SITE_DOCS_API, SITE_DOC_CATEGORIES, type SiteDoc } from "@/components/role-documents";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/projects/site-plan-sections";
import { useSites } from "@/lib/use-sites";

const MAX = 5 * 1024 * 1024;

export function ManageSiteDocs() {
  const sites = useSites();
  const [docs, setDocs] = useState<SiteDoc[]>([]);
  const [error, setError] = useState("");
  const load = () => fetch("/api/site-docs", { cache: "no-store" }).then((r) => r.json()).then(setDocs).catch(() => setError("Could not load site documents."));
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { file, ...data } = Object.fromEntries(new FormData(form)) as unknown as Record<string, string> & { file: File };
    if (file.size > MAX) return setError(`${file.name}: file must be under 5 MB.`);
    const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(file); });
    try {
      const res = await fetch("/api/site-docs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, file: url, fileName: file.name }) });
      if (!res.ok) return setError((await res.json()).error);
    } catch { return setError("Could not save the document. Try again."); }
    setError(""); form.reset(); load();
  }

  async function remove(d: SiteDoc) {
    if (!confirm(`Remove "${d.title}" for everyone?`)) return;
    const res = await fetch(`/api/site-docs?id=${d.id}`, { method: "DELETE" });
    setError(res.ok ? "" : "Could not remove the document.");
    load();
  }

  return (
    <div className="mb-6 space-y-4">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Card>
        <CardTitle title="Add a site document (visible in every dashboard)" />
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
          <input name="site" list="site-doc-sites" required placeholder="Site" aria-label="Site" className={inputClass} />
          <datalist id="site-doc-sites">{[...new Set([...sites.map((p) => p.name), ...docs.map((d) => d.site)])].map((n) => <option key={n} value={n} />)}</datalist>
          <select name="category" required aria-label="Category" defaultValue="" className={inputClass}>
            <option value="" disabled>Category…</option>
            {SITE_DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input name="title" required placeholder="Title, e.g. Fire exit layout - Block A" aria-label="Title" className={inputClass} />
          <input name="note" placeholder="Short note (optional)" aria-label="Note" className={inputClass} />
          <PreviewFileInput name="file" required accept=".pdf,.dwg,.dxf,image/*" className="text-sm" />
          <button type="submit" className={buttonStyles("primary")}>Add document</button>
        </form>
      </Card>
      <Card>
        <CardTitle title="Site documents" />
        {!docs.length && <p className="text-sm text-muted">Nothing added yet.</p>}
        <ul className="divide-y divide-border">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{d.title} <span className="rounded-full bg-surface-muted px-2 text-xs text-muted">{d.category}</span></p>
                <p className="text-xs text-muted">{d.site} · {new Date(d.at).toLocaleDateString("en-IN")} · <a href={`${SITE_DOCS_API}?file=${d.id}`} target="_blank" rel="noreferrer" className="text-primary underline">{d.fileName}</a></p>
              </div>
              <button type="button" onClick={() => remove(d)} className={buttonStyles("outline")}>Remove</button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
