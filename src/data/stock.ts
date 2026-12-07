// Stock workflow dummy data: har cheez ka sirf 1 example.
import type { Allocation, Movement, StockRequest } from "@/lib/stock-flow";

// Superadmin ne Riverside ko limited stock allocate kiya
export const seedAllocations: Allocation[] = [
  { id: "AL-1001", siteId: "riverside", item: "Cement", unit: "bags", qty: 500, note: "Initial stock for new site", by: "Rajesh Mehta", at: "2026-11-20T10:00" },
];

// Senior Engineer ne fault ke wajah se stock maanga, abhi Accountant ki approval baaki
export const seedRequests: StockRequest[] = [
  {
    id: "SR-1000", siteId: "riverside", blockId: "riverside-b", item: "Cement", unit: "bags", qty: 80,
    reasonType: "Replacement", reason: "Damaged bags from rain, replaced for Block B slab.",
    urgency: "Normal", requestedBy: "Sagar More", requesterRole: "junior", createdAt: "2026-12-01T11:00",
    flow: ["senior", "accountant", "pm", "store"], step: 4, status: "closed",
    log: [{ stage: "request", action: "requested", by: "Sagar More", role: "junior", at: "2026-12-01T11:00", remark: "Damaged bags from rain." }],
    issue: { qty: 80, receiver: "XYZ Build", proof: "gate-slip", at: "2026-12-02T09:30", by: "Ramesh Pawar" },
    invoice: { no: "INV-501", date: "2026-12-03", vendor: "Shree Traders", rate: 400, gst: 18, amount: 37760, paidOn: "2026-12-05T12:00", payRef: "UTR-8841" },
  },
  {
    id: "SR-1001", siteId: "riverside", blockId: "riverside-a", item: "Cement", unit: "bags", qty: 150,
    reasonType: "Fault / rework", reason: "Floor 3 screed failed quality check, rework needed.",
    urgency: "High", requestedBy: "Vikas Rane", requesterRole: "senior", createdAt: "2026-12-06T16:30",
    flow: ["accountant", "pm", "store"], step: 0, status: "pending",
    log: [{ stage: "request", action: "requested", by: "Vikas Rane", role: "senior", at: "2026-12-06T16:30", remark: "Floor 3 screed failed quality check, rework needed." }],
  },
];

// GRN / return / damaged / adjustment: shuru me khali (Stock Keeper entry karega)
export const seedMovements: Movement[] = [];
