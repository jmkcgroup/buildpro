// Conditional classes jodne ke liye: cn("a", isActive && "b")
export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
