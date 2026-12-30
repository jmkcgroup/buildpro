// Up to two initials of a name; "?" when the name is missing
export const initials = (name?: string | null) =>
  (name ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

// For joining conditional classes: cn("a", isActive && "b")
export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
