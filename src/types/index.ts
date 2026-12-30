

export type KpiIcon = "projects" | "sites" | "progress" | "issues" | "critical";

export type Kpi = {
  id: string;
  label: string;
  value: string;
  icon: KpiIcon;
  href: string;
  trend: {
    text: string;         // "2 this month"
    direction: "up" | "down";
    good: boolean;        // green (true) or red (false)
  };
  history: number[];      // last 6 months (sparkline)
  highlight?: boolean;    // highlight the critical card in red
};

export type HealthSlice = {
  key: Health;
  label: string;
  value: number;          // projects count
  color: string;          // CSS color / variable
};

export type Health = "on-track" | "at-risk" | "delayed";

export type SiteSummary = {
  id: string;
  name: string;
  area: string;
  stage: string;
  progress: number;
  health: Health;
  lat: number;
  lng: number;
};

export type Project = SiteSummary & {
  stageProgress: number;  // how much of the current stage is done (%)
  stageList?: { name: string; progress: number; plannedStart?: string; plannedEnd?: string; activities: { name: string; done: boolean }[] }[];
  manager: string;
  budgetCr: number;       // budget (crore)
  startDate: string;      // ISO "2026-04-01"
  targetDate: string;
  openIssues: number;
  sites: number;
  contractors: number;
};

// A block/tower inside a project (Sites & Stages page)
export type Site = {
  id: string;             // "sunrise-a"
  name: string;           // "Block A"
  projectId: string;
  projectName: string;
  area: string;
  stage: string;
  stageProgress: number;
  progress: number;
  health: Health;
  engineer: string;
  workersToday: number;
  openIssues: number;
  stages: Pick<ProjectStage, "name" | "color" | "status" | "progress" | "plannedEnd">[];
};

export type StageStatus = "completed" | "in-progress" | "pending";

export type StageActivity = {
  name: string;
  done: boolean;
  start: string;          // ISO date
  end: string;
  reason?: string;        // why it is pending (issue / delay)
};

export type ApprovalState = "approved" | "pending" | "rejected";

export type StageApproval = {
  role: string;
  name: string;
  status: ApprovalState;
  date?: string;
  note?: string;          // issue reason on reject
};

export type ProjectStage = {
  name: string;
  color: string;
  status: StageStatus;
  progress: number;       // 0-100
  plannedStart: string;   // ISO date
  plannedEnd: string;
  startFraction: number;  // position on the project timeline (0-1), for Gantt
  endFraction: number;
  activities: StageActivity[];
  approvals: StageApproval[];   // Supervisor -> Jr Engineer -> Sr Engineer -> Asst PM -> PM
  issues: { id: string; title: string }[];  // open issues on this stage
  schedule: { text: string; tone: "success" | "warning" | "danger" | "muted" };
};

export type Priority = "critical" | "high" | "medium" | "low";

export type IssueStatus = "open" | "in-progress" | "resolved" | "closed";

export type Issue = {
  id: string;             // "IR-1042"
  projectId: string;
  projectName: string;
  title: string;
  category?: string;      // from the Issue Categories master (new issues)
  stage: string;
  location: string;       // "Block A, 5th floor"
  priority: Priority;
  status: IssueStatus;
  assignedTo: string;     // contractor
  manager?: string;       // project manager of the floor zone (auto from block + floor)
  raisedBy: string;
  raisedOn: string;       // ISO date
  resolvedOn?: string;
  closedOn?: string;
  closedBy?: string;
  pending?: string;       // why it is not resolved yet
  log?: { text: string; by: string; on: string; photo?: import("@/components/camera-proof").PhotoProof; proof?: Proof }[]; // status updates
  photo?: import("@/components/camera-proof").PhotoProof;    // taken while raising
  fixPhoto?: import("@/components/camera-proof").PhotoProof; // taken while resolving
  source?: string;
  step?: number;
};

export type IssueStep = {
  label: string;
  done: boolean;
  date?: string;
  by?: string;
  note?: string;
};

export type ChecklistStatus = "pending" | "in-progress" | "approved" | "rejected";

export type Checklist = {
  id: string;             // "CL-301"
  projectId: string;
  projectName: string;
  title: string;
  type: "safety" | "quality";
  stage: string;
  location: string;
  items: { text: string; result: "ok" | "not-ok" | "pending" }[];
  status: ChecklistStatus;
  submittedBy: string;
  submittedOn: string;    // ISO date
  remarks?: string;
};

export type Contractor = {
  id: string;
  name: string;
  trade: string;
  rating: number;         // 1-5
  phone: string;
};

export type ContractType = "Item rate" | "Lump sum" | "Labour supply" | "Rate contract";
export type ContractStatus = "active" | "expiring" | "completed";

export type Contract = {
  id: string;             // "CT-2026-001"
  contractorId: string;
  projectId: string;
  type: ContractType;
  scope: string;
  valueLakh: number;      // contract value (lakh)
  paidLakh: number;
  startDate: string;
  endDate: string;
  status: ContractStatus;
};

// Summary of one contractor for the Contractors page (calculated on the server)
export type ContractorSummary = Contractor & {
  projects: { id: string; name: string; behind: boolean }[];
  workersToday: number;
  openIssues: number;
  contracts: Contract[];
};

// Which project a contractor is working on
export type Assignment = {
  projectId: string;
  contractorId: string;
  behindSchedule: boolean;
};

export type AttendanceStatus = "present" | "late" | "absent";

export type Worker = {
  id: string;             // "W-10234"
  name: string;
  projectId: string;
  contractorId: string;
  skill: "Skilled" | "Semi-skilled" | "Helper";
  status: AttendanceStatus;
  inTime?: string;        // "08:05"
  outTime?: string;
  wage: number;           // today's wage (absent = 0)
  history?: import("@/lib/attendance").AttendanceRecord[]; // attendance saved in the backend
  kyc: "verified" | "pending";
  // Registration details
  photo?: string;         // image URL; initials are shown when missing
  age?: number;
  phone?: string;
  address?: string;
};

export type ReplacementRequest = {
  id: string;
  projectId: string;
  contractorId: string;
  workerName: string;
  reason: string;
  raisedOn: string;       // ISO date
};

export type TeamMember = { name: string; role: string };

export type KeyAlert = {
  id: string;
  count: number;
  text: string;
  severity: "danger" | "warning" | "info";
  icon: "critical" | "checklist" | "contractor" | "worker";
  href: string;
};

export type IssuePriority = { label: string; count: number; color: string };

export type WeeklyIssues = { week: string; raised: number; closed: number };

export type StageCount = {
  stage: string;
  sites: number;
  color: string;
};

// shared.proof component in the backend
export type Proof = { file?: { id: number; url: string } | null; lat?: number; lng?: number; takenAt?: string };
