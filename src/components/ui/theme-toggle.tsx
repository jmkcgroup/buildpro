"use client";

import { Moon, Sun } from "lucide-react";
import { getTheme, setTheme } from "@/lib/theme";

// Icon CSS se switch hota hai (dark: class), isliye React state ki zaroorat nahi.
export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={() => setTheme(getTheme() === "dark" ? "light" : "dark")}
      aria-label="Toggle dark mode"
      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
    >
      <Moon size={18} className="dark:hidden" />
      <Sun size={18} className="hidden dark:block" />
    </button>
  );
}
