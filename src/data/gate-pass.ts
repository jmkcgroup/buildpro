// Gate Pass: entry of a truck / visitor / material arriving at the site. Dummy: only 1 example.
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

export const gatePasses: GatePass[] = [
  {
    id: "GP-1001", kind: "material", siteId: "riverside", company: "Shree Cement Traders",
    vehicleNo: "MH12 AB 4521", vehicleType: "10-wheeler truck",
    driverName: "Ganesh Patil", driverMobile: "+91 98220 55001",
    aadhaar: "4821 7733 4321", licence: "MH12 2019 0045678", companyCard: "SCT-2210",
    materials: [{ item: "Cement", qty: "200", unit: "bags" }], challan: "CH-2210",
    peopleCount: 2, peopleNames: "Ganesh Patil (driver), Rohan (helper)",
    inTime: "2026-12-07T09:10", verified: true, verifiedBy: "Suresh (Gate Keeper)", status: "inside",
  },
];
