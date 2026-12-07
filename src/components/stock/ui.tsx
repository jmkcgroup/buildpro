"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import type { Role } from "@/lib/stock-flow";
import { useDialog } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";

export const fieldClass = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary";
export const areaClass = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block text-xs font-medium text-muted", className)}>
      {label}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={cn("flex max-h-[90vh] w-full flex-col rounded-2xl bg-surface shadow-2xl outline-none", wide ? "max-w-2xl" : "max-w-md")}>
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-muted"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ title, badges, onClose, children, footer }: { title: string; badges?: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40">
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="flex h-full w-full max-w-lg flex-col bg-surface shadow-2xl outline-none">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <span className="font-mono text-sm text-muted">{title}</span>
          {badges}
          <button onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-1.5 text-muted hover:bg-surface-muted"><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t border-border p-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={cn("flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            value === t.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground")}>
          {t.label}
          {t.count ? <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="px-4 py-10 text-center text-sm text-muted">{text}</p>;
}

export const tableWrap = "overflow-hidden rounded-2xl border border-border bg-surface";
export const th = "px-4 py-2.5 font-medium";
export const td = "px-4 py-2.5";
