// For joining conditional classes: cn("a", isActive && "b")
export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
