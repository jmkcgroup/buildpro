// Stock request workflow: rules + helpers (pure functions, no React).
// Flow: Contractor -> Project Manager -> Store Keeper checks -> Superadmin approves
//       -> Accountant bills -> Store Keeper sends material -> Contractor confirms receipt.
// Payment is marked by the Accountant any time after the bill.

export type Role = "superadmin" | "pm" | "accountant" | "stock-keeper" | "senior" | "junior" | "contractor";

// Each dashboard's role is fixed by config.defaultRole (will come from the user on login).
export const roles: { id: Role; label: string; user: string }[] = [
  { id: "superadmin", label: "Superadmin", user: "Rajesh Mehta" },
  { id: "pm", label: "Project Manager", user: "Amit Sharma" },
  { id: "accountant", label: "Accountant", user: "Neha Joshi" },
  { id: "stock-keeper", label: "Store Keeper", user: "Ramesh Pawar" },
  { id: "senior", label: "Senior Engineer", user: "Vikas Rane" },
  { id: "junior", label: "Junior Engineer", user: "Sagar More" },
  { id: "contractor", label: "Contractor", user: "XYZ Build" },
];
export const roleLabel = (r: Role) => roles.find((x) => x.id === r)!.label;

export type Stage = "pm" | "store" | "superadmin" | "accountant" | "dispatch" | "receive";
export const stageMeta: Record<Stage, { label: string; short: string; role: Role }> = {
  pm: { label: "Project Manager forwards to Store Keeper", short: "Project Manager", role: "pm" },
  store: { label: "Store Keeper checks stock", short: "Store Keeper", role: "stock-keeper" },
  superadmin: { label: "Superadmin approval", short: "Superadmin", role: "superadmin" },
  accountant: { label: "Accountant bill / invoice", short: "Accountant", role: "accountant" },
  dispatch: { label: "Store Keeper sends material", short: "Dispatch", role: "stock-keeper" },
  receive: { label: "Contractor confirms receipt", short: "Receipt", role: "contractor" },
};

export type Status = "pending" | "rejected" | "dispatched" | "closed";
export const statusMeta: Record<Status, { label: string; badge: string }> = {
  pending: { label: "In approval", badge: "bg-warning/10 text-warning" },
  rejected: { label: "Rejected", badge: "bg-danger/10 text-danger" },
  dispatched: { label: "Material sent", badge: "bg-info/10 text-info" },
  closed: { label: "Received", badge: "bg-success/10 text-success" },
};

export type LogEntry = {
  stage: Stage | "request" | "payment";
  action: "requested" | "approved" | "checked" | "billed" | "dispatched" | "received" | "rejected" | "paid";
  by: string;
  role: Role;
  at: string;
  remark?: string;
};

export type Invoice = { no: string; date: string; vendor: string; rate: number; gst: number; amount: number; note?: string; paidOn?: string; payRef?: string };

export type StockRequest = {
  id: string;
  siteId: string;
  blockId?: string; // for which block (optional)
  item: string;
  unit: string;
  qty: number;
  reasonType: string;
  reason: string;
  urgency: "Normal" | "High" | "Critical";
  requestedBy: string;
  requesterRole: Role;
  createdAt: string;
  flow: Stage[];
  step: number; // how many stages are done
  status: Status;
  overLimit?: boolean; // site balance was less than the quantity asked
  log: LogEntry[];
  issue?: { qty: number; receiver: string; proof: string; at: string; by: string };
  invoice?: Invoice;
};

// Stock entries at the site: GRN (goods received), Return, Damaged, Adjustment
export type MovementType = "grn" | "return" | "damaged" | "adjustment";
export type Movement = {
  id: string; type: MovementType; siteId: string; item: string; unit: string; qty: number;
  dir: 1 | -1; ref: string; note: string; by: string; at: string;
  gateKey?: string; // the vehicle at the gate that brought it
};
export const movementMeta: Record<MovementType, string> = { grn: "Goods received", return: "Returned", damaged: "Damaged", adjustment: "Adjustment" };

export type Allocation = { id: string; siteId: string; blockId?: string; item: string; unit: string; qty: number; note: string; by: string; at: string };

export type Actor = { role: Role; by: string; at: string };

export const reasonTypes = ["Fault / rework", "Shortage", "Extra work", "Replacement"];

// ---------- Dates (timezone-safe local strings "YYYY-MM-DDTHH:mm") ----------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");
export function nowLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fmtDT(s?: string) {
  if (!s) return "—";
  const [d, t] = s.split("T");
  const [, m, day] = d.split("-");
  return `${day} ${MONTHS[Number(m) - 1]}${t ? `, ${t}` : ""}`;
}
export function duration(from: string, to: string) {
  const mins = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
}

// Stage waiting for someone (a dispatched request still waits for the receipt)
export const currentStage = (r: StockRequest): Stage | undefined =>
  r.status === "pending" || r.status === "dispatched" ? r.flow[r.step] : undefined;
export const canAct = (r: StockRequest, role: Role) => {
  const s = currentStage(r);
  return !!s && stageMeta[s].role === role;
};

export const newRequestFlow = (): Stage[] => ["pm", "store", "superadmin", "accountant", "dispatch", "receive"];

export function waitingText(r: StockRequest) {
  const s = currentStage(r);
  return s ? `Waiting: ${stageMeta[s].short}` : statusMeta[r.status].label;
}

// Close the current stage with a log entry
function advance(r: StockRequest, a: Actor, action: LogEntry["action"], remark?: string): StockRequest {
  return { ...r, step: r.step + 1, log: [...r.log, { stage: r.flow[r.step], action, ...a, remark }] };
}

export const approve = (r: StockRequest, a: Actor, remark: string) => advance(r, a, r.flow[r.step] === "store" ? "checked" : "approved", remark);

export function reject(r: StockRequest, a: Actor, remark: string): StockRequest {
  return { ...r, status: "rejected", log: [...r.log, { stage: r.flow[r.step], action: "rejected", ...a, remark }] };
}

export const billRequest = (r: StockRequest, a: Actor, invoice: Invoice): StockRequest =>
  ({ ...advance(r, a, "billed", `Invoice ${invoice.no}`), invoice });

export const dispatchStock = (r: StockRequest, a: Actor, d: { receiver: string; proof: string }): StockRequest => ({
  ...advance(r, a, "dispatched", `${r.qty} ${r.unit} · ${d.proof}`), status: "dispatched",
  issue: { qty: r.qty, ...d, at: a.at, by: a.by },
});

export const receiveStock = (r: StockRequest, a: Actor): StockRequest => ({ ...advance(r, a, "received"), status: "closed" });

export function payRequest(r: StockRequest, a: Actor, payRef: string): StockRequest {
  return {
    ...r, invoice: { ...r.invoice!, paidOn: a.at, payRef },
    log: [...r.log, { stage: "payment", action: "paid", ...a, remark: payRef }],
  };
}

// ---------- Site stock ledger ----------
export type LedgerRow = {
  siteId: string; item: string; unit: string;
  allocated: number; received: number; issued: number; adjusted: number; balance: number;
};

export function buildLedger(allocs: Allocation[], moves: Movement[], reqs: StockRequest[]): LedgerRow[] {
  const rows = new Map<string, LedgerRow>();
  const row = (siteId: string, item: string, unit: string) => {
    const k = `${siteId}|${item}`;
    if (!rows.has(k)) rows.set(k, { siteId, item, unit, allocated: 0, received: 0, issued: 0, adjusted: 0, balance: 0 });
    return rows.get(k)!;
  };
  for (const a of allocs) row(a.siteId, a.item, a.unit).allocated += a.qty;
  for (const m of moves) {
    const r = row(m.siteId, m.item, m.unit);
    if (m.type === "grn") r.received += m.qty;
    else r.adjusted += m.dir * m.qty;
  }
  // Material sent against a request is bought for it: counted as received and issued
  for (const q of reqs) {
    if (!q.issue) continue;
    const r = row(q.siteId, q.item, q.unit);
    r.issued += q.issue.qty;
    if (q.invoice) r.received += q.issue.qty;
  }
  for (const r of rows.values()) r.balance = r.allocated + r.received + r.adjusted - r.issued;
  return [...rows.values()];
}

export const isLow = (r: LedgerRow) => r.balance <= 0 || r.balance < (r.allocated + r.received) * 0.2;

export const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
