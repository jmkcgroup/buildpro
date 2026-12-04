"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { flatNavigation } from "@/lib/navigation";
import { useDialog } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";

// Ctrl+K search popup: type karke kisi bhi page par jump karein.
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  useDialog(boxRef, onClose);

  const q = query.trim().toLowerCase();
  const results = flatNavigation.filter(
    (item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q),
  );

  function go(href: string) {
    router.push(href);
    onClose();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[activeIndex]) {
      go(results[activeIndex].href);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 px-4 pt-[15vh]">
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label="Search pages" tabIndex={-1} className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl outline-none">
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search size={18} className="text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search pages…"
            aria-label="Search pages"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted">ESC</kbd>
        </div>

        <ul className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No results for “{query}”</li>}
          {results.map((item, i) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <button
                  onClick={() => go(item.href)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm",
                    i === activeIndex ? "bg-primary-soft text-primary" : "text-foreground",
                  )}
                >
                  <Icon size={18} className="shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-xs text-muted">{item.group}</span>
                  {i === activeIndex && <CornerDownLeft size={14} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
