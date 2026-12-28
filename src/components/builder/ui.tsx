"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { builderSave } from "@/lib/builder-actions";

export const input = "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary disabled:opacity-60";
export const check = "h-4 w-4 accent-[var(--color-primary)] disabled:opacity-40";

// save, show the error, reload the page data
export function useSave() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const save = (what: Parameters<typeof builderSave>[0], body: object, done?: (id?: string | number) => void) =>
    start(async () => {
      const result = await builderSave(what, body);
      setError(result.error ?? "");
      if (result.error) return;
      router.refresh();
      done?.(result.id);
    });
  return { save, error, pending };
}

export const Err = ({ text }: { text: string }) => (text ? <p role="alert" className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{text}</p> : null);
