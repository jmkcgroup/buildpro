"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { FilePreview } from "@/components/ui/file-preview";
import { buttonStyles } from "@/components/ui/button";
import { recordDelete, recordSave } from "@/lib/builder-actions";
import type { Item, Site, ViewField, ViewModule } from "@/lib/builder-types";
import { check, Err, input } from "./ui";

type Options = Record<string, { id: string; label: string }[]>;
type Values = Record<string, unknown>;

export function RecordForm({ module, item, sites, relations }: { module: ViewModule; item: Item | null; sites: Site[]; relations: Options }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [changes, setChanges] = useState<Values>({});
  const [picked, setPicked] = useState<Record<string, File>>({});
  const [uploading, setUploading] = useState(false);
  const canSave = item ? module.actions.includes("edit") && module.fields.some((f) => f.access === "edit") : true;
  const value = (key: string) => (key in changes ? changes[key] : (item?.data[key] ?? ""));
  const set = (key: string, v: unknown) => setChanges((c) => ({ ...c, [key]: v }));
  const back = () => { router.push(`/my/${module.key}`); router.refresh(); };

  async function upload(f: ViewField, file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("The file must be 5 MB or smaller.");
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch(`/files?module=${module.key}&field=${f.key}`, { method: "POST", body }).catch(() => null);
    const json = await res?.json().catch(() => null);
    setUploading(false);
    if (!res?.ok || !json?.id) return setError(json?.error ?? "Could not upload the file.");
    setError("");
    set(f.key, json.id);
    setPicked((p) => ({ ...p, [f.key]: file }));
  }

  function control(f: ViewField, disabled: boolean) {
    const v = value(f.key);
    const text = String(v ?? "");
    const common = { disabled, required: f.required && !disabled, className: input, "aria-label": f.label };
    // read-only: show the readable value the server sent
    if (disabled && ["site", "relation", "multi-select", "yes-no", "dropdown"].includes(f.type)) return <input {...common} value={item?.labels[f.key] ?? ""} readOnly />;
    if (f.type === "long-text") return <textarea {...common} className={`${input} h-24 py-2`} value={text} onChange={(e) => set(f.key, e.target.value)} />;
    if (f.type === "yes-no") return <input type="checkbox" className={check} aria-label={f.label} checked={v === true} onChange={(e) => set(f.key, e.target.checked)} />;
    if (f.type === "multi-select") {
      const chosen = Array.isArray(v) ? (v as string[]) : [];
      return (
        <div className="flex flex-wrap gap-4">
          {f.options.map((o) => (
            <label key={o} className="flex items-center gap-2"><input type="checkbox" className={check} checked={chosen.includes(o)} onChange={(e) => set(f.key, e.target.checked ? [...chosen, o] : chosen.filter((x) => x !== o))} /> {o}</label>
          ))}
        </div>
      );
    }
    if (["dropdown", "site", "relation"].includes(f.type)) {
      const options = f.type === "site" ? sites.map((s) => ({ id: s.id, label: s.name })) : f.type === "relation" ? (relations[f.key] ?? []) : f.options.map((o) => ({ id: o, label: o }));
      return (
        <select {...common} value={text} onChange={(e) => set(f.key, e.target.value)}>
          <option value="">Select…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          {text && !options.some((o) => o.id === text) && <option value={text}>{item?.labels[f.key]}</option>}
        </select>
      );
    }
    if (f.type === "file") {
      const saved = item?.data[f.key] && !(f.key in changes);
      return (
        <div className="space-y-2">
          {saved ? (
            <a className="block w-fit text-primary" target="_blank" rel="noreferrer" href={`/files?module=${module.key}&id=${item.id}&field=${f.key}`}>
              <FilePreview src={`/files?module=${module.key}&id=${item.id}&field=${f.key}`} name={item.labels[f.key]} />
              {item.labels[f.key]}
            </a>
          ) : null}
          {picked[f.key] && <FilePreview file={picked[f.key]} />}
          {!disabled && <input type="file" aria-label={f.label} required={f.required && !v} onChange={(e) => upload(f, e.target.files?.[0])} />}
          {disabled && !saved && <p className="text-muted">No file</p>}
        </div>
      );
    }
    const type = f.type === "number" || f.type === "currency" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "phone" ? "tel" : "text";
    return <input {...common} type={type} step="any" value={text} onChange={(e) => set(f.key, e.target.value)} />;
  }

  return (
    <Card className="max-w-2xl">
      <Err text={error} />
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const result = await recordSave(module.key, item?.id ?? null, changes);
            if (result.error) return setError(result.error);
            back();
          });
        }}
      >
        {module.fields.map((f) => (
          <div key={f.key} className="text-sm">
            <p className="mb-1.5 font-medium">{f.label}{f.type === "currency" && " (₹)"}{f.required && " *"}</p>
            {control(f, !canSave || f.access !== "edit")}
          </div>
        ))}
        <div className="flex flex-wrap gap-2 pt-2">
          {canSave && <button disabled={pending || uploading} className={buttonStyles("primary")}>{uploading ? "Uploading…" : "Save"}</button>}
          <button type="button" className={buttonStyles("outline")} onClick={back}>Back</button>
          {item && module.actions.includes("delete") && (
            <button
              type="button"
              disabled={pending}
              className={buttonStyles("outline", "text-danger")}
              onClick={() => confirm("Delete this record?") && start(async () => { const r = await recordDelete(module.key, item.id); if (r.error) return setError(r.error); back(); })}
            >
              Delete
            </button>
          )}
        </div>
      </form>
    </Card>
  );
}
