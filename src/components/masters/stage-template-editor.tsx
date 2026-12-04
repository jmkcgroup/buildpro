"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { stagesOf, useMaster, type MasterItem } from "@/lib/masters";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputCls = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

// Bayein: Block / Work Types. Dayein: chune hue type ki stages (order me).
export function StageTemplateEditor() {
  const [types, save] = useMaster("block-types");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = types.find((t) => t.id === selectedId) ?? types[0];

  function saveStages(id: string, stages: string[]) {
    save(types.map((t) => (t.id === id ? { ...t, stages: stages.join("\n") } : t)));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <Card className="h-fit p-3">
        <p className="px-2 pb-2 text-xs font-medium text-muted">Block / Work Types</p>
        {types.map((t) => (
          <button
            key={t.id}
            onClick={() => setSelectedId(t.id)}
            className={cn(
              "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm",
              t.id === selected?.id ? "bg-primary-soft font-medium text-primary" : "hover:bg-surface-muted",
            )}
          >
            {t.name}
            <span className="text-[11px] text-muted">{stagesOf(t).length} stages</span>
          </button>
        ))}
        <Link href="/masters/block-types" className="mt-2 block px-3 text-xs text-primary hover:underline">
          + Add / rename types
        </Link>
      </Card>

      {selected ? (
        <StageList key={selected.id} type={selected} onSave={(s) => saveStages(selected.id, s)} />
      ) : (
        <Card><p className="py-8 text-center text-sm text-muted">Add a Block / Work Type first.</p></Card>
      )}
    </div>
  );
}

function StageList({ type, onSave }: { type: MasterItem; onSave: (stages: string[]) => void }) {
  const original = stagesOf(type);
  const [stages, setStages] = useState(original);
  const [draft, setDraft] = useState("");
  const clean = stages.map((s) => s.trim());
  const changed = clean.join("\n") !== original.join("\n");
  const invalid = clean.some((s) => !s) || new Set(clean).size !== clean.length;

  const move = (i: number, d: number) => {
    const next = [...stages];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setStages(next);
  };
  const add = () => {
    if (!draft.trim()) return;
    setStages([...stages, draft.trim()]);
    setDraft("");
  };

  return (
    <Card>
      <CardTitle
        title={`${type.name} stages (${stages.length})`}
        action={
          <div className="flex gap-2">
            {changed && <button onClick={() => setStages(original)} className={buttonStyles("outline")}>Undo</button>}
            <button onClick={() => onSave(clean)} disabled={!changed || invalid} className={cn(buttonStyles("primary"), "disabled:opacity-50")}>
              Save
            </button>
          </div>
        }
      />
      <p className="-mt-2 mb-4 text-xs text-muted">
        Naya &quot;{type.name}&quot; add karne par site pe yahi stages, isi order me lagengi.
        {invalid && <span className="ml-2 text-danger">Stage names must be filled and unique.</span>}
      </p>

      <ol className="space-y-2">
        {stages.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold tabular-nums">{i + 1}</span>
            <input value={s} onChange={(e) => setStages(stages.map((x, j) => (j === i ? e.target.value : x)))} className={inputCls} />
            <IconBtn title="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={15} /></IconBtn>
            <IconBtn title="Move down" disabled={i === stages.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></IconBtn>
            <IconBtn title="Delete" danger onClick={() => setStages(stages.filter((_, j) => j !== i))}><Trash2 size={15} /></IconBtn>
          </li>
        ))}
        {stages.length === 0 && <p className="py-4 text-center text-sm text-muted">No stages yet. Add the first one below.</p>}
      </ol>

      <div className="mt-4 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="New stage, e.g. Waterproofing"
          className={inputCls}
        />
        <button onClick={add} disabled={!draft.trim()} className={cn(buttonStyles("outline"), "shrink-0 disabled:opacity-50")}>
          <Plus size={16} /> Add stage
        </button>
      </div>
    </Card>
  );
}

function IconBtn({ title, danger, disabled, onClick, children }: { title: string; danger?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={cn("rounded-lg p-2 text-muted hover:bg-surface-muted disabled:opacity-30", danger ? "hover:text-danger" : "hover:text-foreground")}
    >
      {children}
    </button>
  );
}
