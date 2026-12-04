"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";

// Kisi page mein crash ho to sidebar ke andar hi ye card dikhega.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-danger/10 text-danger">
        <AlertTriangle size={26} />
      </span>
      <h1 className="mt-4 text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">This page could not load. Try again, or go back to the dashboard.</p>
      {digest && <code className="mt-3 rounded-md border border-border bg-surface-muted px-3 py-1 text-xs text-muted">Ref: {digest}</code>}
      <div className="mt-6 flex gap-3">
        <button
          onClick={() => retry()}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <RotateCw size={16} /> Try again
        </button>
        <Link href="/dashboard" className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-surface-muted">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
