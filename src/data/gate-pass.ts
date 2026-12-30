export type GateKind = "material" | "visitor" | "other";
export const gateKindMeta: Record<GateKind, string> = { material: "Material / Vehicle", visitor: "Site Visitor", other: "Other" };

export type GateStatus = "inside" | "exited" | "rejected";
export const gateStatusMeta: Record<GateStatus, { label: string; badge: string }> = {
  inside: { label: "Inside", badge: "bg-success/10 text-success" },
  exited: { label: "Exited", badge: "bg-surface-muted text-muted" },
  rejected: { label: "Rejected", badge: "bg-danger/10 text-danger" },
};

export type GatePass = {
  id: string;
  kind: GateKind;
  siteId: string;
  company: string;
  vehicleNo?: string;
  vehicleType?: string;
  vehiclePhoto?: string; // small thumbnail (data URL)
  driverName: string;
  driverMobile: string;
  driverPhoto?: string;
  aadhaar?: string;
  licence?: string;
  companyCard?: string; // company ID card no.
  materials: { item: string; qty: string; unit: string }[];
  challan?: string;
  peopleCount: number;
  peopleNames?: string;
  purpose?: string; // for visitor / other
  inTime: string;
  outTime?: string;
  verified: boolean;
  verifiedBy: string;
  remark?: string;
  status: GateStatus;
};

export const gatePasses: GatePass[] = [];
