"use client";

import { buttonStyles } from "@/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="py-10 text-center">
      <p className="mb-3 text-sm text-muted">Something went wrong while loading this page.</p>
      <button className={buttonStyles("outline")} onClick={reset}>Try again</button>
    </div>
  );
}
