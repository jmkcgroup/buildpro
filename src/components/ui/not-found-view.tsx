"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

// 404 UI: jo URL khola gaya wo bhi dikhata hai.
export function NotFoundView({ fullScreen = false }: { fullScreen?: boolean }) {
  const pathname = usePathname();
  return (
    <div className={`flex flex-col items-center justify-center p-6 text-center ${fullScreen ? "min-h-screen" : "py-24"}`}>
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-4 text-xl font-semibold">Page not found</h1>
      <code className="mt-3 rounded-md border border-border bg-surface-muted px-3 py-1 text-sm text-muted">{pathname}</code>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        <ArrowLeft size={16} /> Go to Dashboard
      </Link>
    </div>
  );
}
