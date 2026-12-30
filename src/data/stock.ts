import { type Allocation, type Movement, type StockRequest } from "@/lib/stock-flow";

// Superadmin allocated limited stock to the sites
export const seedAllocations: Allocation[] = [];

export const seedRequests: StockRequest[] = [];

// GRN / return / damaged / adjustment: empty at the start (Stock Keeper will enter them)
export const seedMovements: Movement[] = [];
