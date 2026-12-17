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
  {"id":"GP-1001","kind":"material","siteId":"sunrise","company":"Shree Cement Traders","driverName":"Ganesh Patil","driverMobile":"+91 98220 55001","materials":[{"item":"Cement","qty":"200","unit":"bags"}],"peopleCount":2,"inTime":"2026-12-17T09:10","verified":true,"verifiedBy":"Suresh (Gate Keeper)","status":"inside","vehicleNo":"MH12 AB 4521","vehicleType":"10-wheeler truck","licence":"MH12 2019 0045678","aadhaar":"XXXX XXXX 4321","challan":"CH-2210","peopleNames":"Ganesh Patil (driver), Rohan (helper)"},
  {"id":"GP-1002","kind":"visitor","siteId":"sunrise","company":"Kohler Tiles","driverName":"Nitin Deshmukh","driverMobile":"+91 98220 55002","materials":[],"peopleCount":1,"inTime":"2026-12-16T11:00","verified":true,"verifiedBy":"Suresh (Gate Keeper)","status":"exited","purpose":"Tile sample approval","outTime":"2026-12-16T12:20"},
  {"id":"GP-1003","kind":"material","siteId":"metro","company":"Anchor Cables","driverName":"Santosh Kale","driverMobile":"+91 98220 55003","materials":[{"item":"Cable 4 sq.mm","qty":"40","unit":"coils"}],"peopleCount":1,"inTime":"2026-12-15T10:30","verified":true,"verifiedBy":"Suresh (Gate Keeper)","status":"exited","vehicleNo":"MH14 CD 7788","vehicleType":"Tempo","challan":"CH-5521","outTime":"2026-12-15T11:45"},
  {"id":"GP-1004","kind":"material","siteId":"metro","company":"Unknown supplier","driverName":"Raju Pawar","driverMobile":"+91 98220 55004","materials":[{"item":"Sand","qty":"4","unit":"brass"}],"peopleCount":1,"inTime":"2026-12-16T16:05","verified":false,"verifiedBy":"Suresh (Gate Keeper)","status":"rejected","vehicleNo":"MH12 XY 1010","vehicleType":"Dumper","remark":"No challan, sent back from gate"},
  {"id":"GP-1005","kind":"material","siteId":"greenview","company":"Jindal Steel Depot","driverName":"Iqbal Shaikh","driverMobile":"+91 98220 55005","materials":[{"item":"Steel (TMT)","qty":"3","unit":"tonnes"}],"peopleCount":1,"inTime":"2026-12-17T08:20","verified":true,"verifiedBy":"Suresh (Gate Keeper)","status":"inside","vehicleNo":"MH12 KL 9034","vehicleType":"Truck","challan":"CH-8812"},
];
