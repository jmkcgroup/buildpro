import { cn } from "@/lib/utils";

// Button styles: <button> aur <Link> dono par lagti hain.
export function buttonStyles(variant: "primary" | "outline" = "primary", className?: string) {
  return cn(
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors",
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-primary-hover"
      : "border border-border bg-surface text-foreground hover:bg-surface-muted",
    className,
  );
}
