// Dummy issues: only 2 examples per project (dashboard, project tab and Issues page all read from here).
import type { Issue, Project } from "@/types";

export const issues: Issue[] = [
  {"id":"IR-1001","projectId":"sunrise","projectName":"Sunrise Enclave","title":"Water leakage at bathroom slab","stage":"Floor Finishing","location":"Block A, 3rd floor","priority":"critical","status":"open","assignedTo":"XYZ Build","raisedBy":"Quality Team","raisedOn":"2026-12-09","category":"Quality Defect","pending":"Waterproofing chemical not delivered yet"},
  {"id":"IR-1002","projectId":"sunrise","projectName":"Sunrise Enclave","title":"Uneven tile levels in lobby","stage":"Floor Finishing","location":"Block A, 1st floor","priority":"medium","status":"in-progress","assignedTo":"XYZ Build","raisedBy":"Supervisor","raisedOn":"2026-12-12","category":"Workmanship","log":[{"text":"Tiles removed, relaying started","by":"XYZ Build","on":"2026-12-14"}]},
  {"id":"IR-1003","projectId":"sunrise","projectName":"Sunrise Enclave","title":"Honeycomb in column C4","stage":"RCC","location":"Block A, 2nd floor","priority":"high","status":"closed","assignedTo":"XYZ Build","raisedBy":"Project Engineer","raisedOn":"2026-11-03","resolvedOn":"2026-11-07","closedOn":"2026-11-08","closedBy":"Amit Sharma"},
  {"id":"IR-1004","projectId":"metro","projectName":"Metro Business Park","title":"Exposed wiring near lift shaft","stage":"Electricals","location":"Block A, 5th floor","priority":"critical","status":"open","assignedTo":"Patil Electricals","raisedBy":"Safety Team","raisedOn":"2026-12-08","category":"Safety Hazard"},
  {"id":"IR-1005","projectId":"metro","projectName":"Metro Business Park","title":"DB box not earthed","stage":"Electricals","location":"Block A, 2nd floor","priority":"high","status":"resolved","assignedTo":"Patil Electricals","raisedBy":"Quality Team","raisedOn":"2026-12-04","resolvedOn":"2026-12-15","log":[{"text":"Earthing done, waiting for check","by":"Patil Electricals","on":"2026-12-15"}]},
  {"id":"IR-1006","projectId":"metro","projectName":"Metro Business Park","title":"Cable tray material short","stage":"Electricals","location":"Block A, 6th floor","priority":"medium","status":"open","assignedTo":"Patil Electricals","raisedBy":"Supervisor","raisedOn":"2026-12-10","category":"Material","pending":"Stock request waiting for Accountant bill"},
  {"id":"IR-1007","projectId":"metro","projectName":"Metro Business Park","title":"Cracked floor tile at entrance","stage":"Floor Finishing","location":"Block A, Ground floor","priority":"low","status":"closed","assignedTo":"XYZ Build","raisedBy":"Supervisor","raisedOn":"2026-10-20","resolvedOn":"2026-10-22","closedOn":"2026-10-23","closedBy":"Priya Kulkarni"},
  {"id":"IR-1008","projectId":"greenview","projectName":"Green View Heights","title":"Column cover blocks missing","stage":"RCC","location":"Block A, 1st floor","priority":"high","status":"open","assignedTo":"Om Civil Works","raisedBy":"Quality Team","raisedOn":"2026-12-15","category":"Quality Defect"},
  {"id":"IR-1009","projectId":"greenview","projectName":"Green View Heights","title":"Excavation edge not barricaded","stage":"RCC","location":"Block A, Ground floor","priority":"low","status":"closed","assignedTo":"Om Civil Works","raisedBy":"Safety Team","raisedOn":"2026-10-02","resolvedOn":"2026-10-02","closedOn":"2026-10-03","closedBy":"Sneha Kulkarni"},
];

export function getIssuesByProject(projectId: string) {
  return issues.filter((i) => i.projectId === projectId);
}

export function countByStatus(list: Issue[]) {
  return {
    open: list.filter((i) => i.status === "open").length,
    inProgress: list.filter((i) => i.status === "in-progress").length,
    resolved: list.filter((i) => i.status === "resolved").length,
    closed: list.filter((i) => i.status === "closed").length,
  };
}

// Latest open / in-progress issues (for the Overview tab)
export function getRecentIssues(p: Project, limit = 4) {
  return getIssuesByProject(p.id)
    .filter((i) => i.status === "open" || i.status === "in-progress")
    .sort((a, b) => b.raisedOn.localeCompare(a.raisedOn))
    .slice(0, limit);
}
