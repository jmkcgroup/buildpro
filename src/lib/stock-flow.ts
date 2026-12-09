// Stock request workflow: rules + helpers (pure functions, no React).
// Flow: Requester -> (Senior, only for juniors) -> Accountant -> Project Manager
//       -> (Superadmin, only above the limit) -> Stock Keeper issue -> Accountant billing -> payment.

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

export type Stage = "senior" | "accountant" | "pm" | "superadmin" | "store";
export const stageMeta: Record<Stage, { label: string; short: string; role: Role }> = {
  senior: { label: "Senior Engineer verification", short: "Senior Engineer", role: "senior" },
  accountant: { label: "Accountant approval", short: "Accountant", role: "accountant" },
  pm: { label: "Project Manager approval", short: "Project Manager", role: "pm" },
  superadmin: { label: "Superadmin approval (over limit)", short: "Superadmin", role: "superadmin" },
  store: { label: "Store Keeper issues stock", short: "Store Keeper", role: "stock-keeper" },
};

export type Status = "pending" | "rejected" | "issued" | "billed" | "closed";
export const statusMeta: Record<Status, { label: string; badge: string }> = {
  pending: { label: "In approval", badge: "bg-warning/10 text-warning" },
  rejected: { label: "Rejected", badge: "bg-danger/10 text-danger" },
  issued: { label: "Pending billing", badge: "bg-info/10 text-info" },
  billed: { label: "Payment due", badge: "bg-primary/10 text-primary" },
  closed: { label: "Closed", badge: "bg-success/10 text-success" },
};

export type LogEntry = {
  stage: Stage | "request" | "billing" | "payment";
  action: "requested" | "approved" | "rejected" | "escalated" | "issued" | "billed" | "paid";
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
  overLimit?: boolean;
  log: LogEntry[];
  issue?: { qty: number; receiver: string; proof: string; at: string; by: string };
  invoice?: Invoice;
};

// Stock entries at the site: GRN (goods received), Return, Damaged, Adjustment
export type MovementType = "grn" | "return" | "damaged" | "adjustment";
export type Movement = {
  id: string; type: MovementType; siteId: string; item: string; unit: string; qty: number;
  dir: 1 | -1; ref: string; note: string; by: string; at: string;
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

// ---------- Request helpers ----------
export const currentStage = (r: StockRequest): Stage | undefined => (r.status === "pending" ? r.flow[r.step] : undefined);
export const canAct = (r: StockRequest, role: Role) => {
  const s = currentStage(r);
  return !!s && stageMeta[s].role === role;
};

export function newRequestFlow(role: Role): Stage[] {
  return role === "junior" ? ["senior", "accountant", "pm", "store"] : ["accountant", "pm", "store"];
}

export function waitingText(r: StockRequest) {
  const s = currentStage(r);
  return s ? `Waiting: ${stageMeta[s].short}` : statusMeta[r.status].label;
}

export function approve(r: StockRequest, a: Actor, remark: string, overLimit: boolean): StockRequest {
  const stage = r.flow[r.step];
  // If more than the limit is requested at a PM's stage, escalate to Superadmin (new stage in between)
  if (stage === "pm" && overLimit) {
    const flow = [...r.flow.slice(0, r.step + 1), "superadmin" as Stage, ...r.flow.slice(r.step + 1)];
    return { ...r, flow, step: r.step + 1, overLimit: true, log: [...r.log, { stage, action: "escalated", ...a, remark }] };
  }
  return { ...r, step: r.step + 1, log: [...r.log, { stage, action: "approved", ...a, remark }] };
}

export function reject(r: StockRequest, a: Actor, remark: string): StockRequest {
  return { ...r, status: "rejected", log: [...r.log, { stage: r.flow[r.step], action: "rejected", ...a, remark }] };
}

export function issueStock(r: StockRequest, a: Actor, d: { qty: number; receiver: string; proof: string }): StockRequest {
  return {
    ...r, status: "issued", step: r.step + 1,
    issue: { ...d, at: a.at, by: a.by },
    log: [...r.log, { stage: "store", action: "issued", ...a, remark: `${d.qty} ${r.unit} to ${d.receiver}` }],
  };
}

export function billRequest(r: StockRequest, a: Actor, invoice: Invoice): StockRequest {
  return { ...r, status: "billed", invoice, log: [...r.log, { stage: "billing", action: "billed", ...a, remark: `Invoice ${invoice.no}` }] };
}

export function payRequest(r: StockRequest, a: Actor, payRef: string): StockRequest {
  return {
    ...r, status: "closed", invoice: { ...r.invoice!, paidOn: a.at, payRef },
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
  for (const q of reqs) if (q.issue) row(q.siteId, q.item, q.unit).issued += q.issue.qty;
  for (const r of rows.values()) r.balance = r.allocated + r.received + r.adjusted - r.issued;
  return [...rows.values()];
}

export const isLow = (r: LedgerRow) => r.balance <= 0 || r.balance < (r.allocated + r.received) * 0.2;

export const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
