// Demo data (one example of each).
import { newRequestFlow, type Allocation, type Movement, type StockRequest } from "@/lib/stock-flow";

// Superadmin allocated limited stock to Riverside
export const seedAllocations: Allocation[] = [
  { id: "AL-1001", siteId: "riverside", item: "Cement", unit: "bags", qty: 500, note: "Initial stock for new site", by: "Rajesh Mehta", at: "2026-11-20T10:00" },
];

export const seedRequests: StockRequest[] = [
  {
    id: "SR-1000", siteId: "riverside", blockId: "riverside-a", item: "Cement", unit: "bags", qty: 150,
    reasonType: "Shortage", reason: "Cement finished, floor 3 screed pending.", urgency: "Normal",
    requestedBy: "XYZ Build", requesterRole: "contractor", createdAt: "2026-12-01T10:00",
    flow: newRequestFlow(), step: 0, status: "pending",
    log: [{ stage: "request", action: "requested", by: "XYZ Build", role: "contractor", at: "2026-12-01T10:00", remark: "Cement finished, floor 3 screed pending." }],
  },
];

// GRN / return / damaged / adjustment: empty at the start (Stock Keeper will enter them)
export const seedMovements: Movement[] = [];
