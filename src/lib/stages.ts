// Construction stages (order + color): the same across the whole app.
export const STAGES = [
  { name: "RCC", color: "#0ea5e9" },
  { name: "Floor Finishing", color: "#8b5cf6" },
  { name: "Electricals", color: "#f59e0b" },
  { name: "Interior & Services", color: "#14b8a6" },
  { name: "Handover", color: "#22c55e" },
] as const;

export function stageColor(name: string) {
  return STAGES.find((s) => s.name === name)?.color ?? "#78716c";
}

// Light stage-colored background + left bar for anything belonging to a stage (issue rows, cards).
export function stageTint(name: string) {
  const color = stageColor(name);
  return { background: `${color}22`, boxShadow: `inset 3px 0 0 ${color}` };
}

// ---------- Date helpers (ISO "YYYY-MM-DD", UTC) ----------
// Which day the dummy data is a "snapshot" of (issue age, stage windows come from this)
// today in India, whatever the clock of the server or the browser says
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const DAY = 86_400_000;

export function isoToMs(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function msToIso(ms: number) {
  return new Date(Math.round(ms / DAY) * DAY).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number) {
  return msToIso(isoToMs(iso) + days * DAY);
}

export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((isoToMs(toIso) - isoToMs(fromIso)) / DAY);
}

// "Today" / "1 day ago" / "5 days ago" (relative to DATA_AS_OF)
export function daysAgoText(iso?: string | null) {
  if (!iso) return "Not set";
  const d = daysBetween(iso, new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
  return d <= 0 ? "Today" : d === 1 ? "1 day ago" : `${d} days ago`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ("2026-05-04", "2026-06-10") -> "4 May – 10 Jun 2026" (the first date omits the year if it is the same year)
export function formatRange(startIso?: string | null, endIso?: string | null) {
  if (!startIso || !endIso) return "Not set";
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const start = sy === Number(endIso.slice(0, 4)) ? `${sd} ${MONTHS[sm - 1]}` : formatDate(startIso);
  return `${start} – ${formatDate(endIso)}`;
}

// "2027-03-31" -> "31 Mar 2027" (same output on server and browser)
export function formatDate(iso?: string | null) {
  if (!iso) return "Not set";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
