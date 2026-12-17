// Issue workflow timeline (pure function: runs on both browser and server).
import type { Issue, IssueStatus, IssueStep } from "@/types";
import { addDays } from "./stages";

// Workflow: Raised -> Assigned -> In progress -> Resolved -> Closed
export function getIssueTimeline(issue: Issue): IssueStep[] {
  const order: IssueStatus[] = ["open", "in-progress", "resolved", "closed"];
  const level = order.indexOf(issue.status);
  const started = addDays(issue.raisedOn, 1);

  return [
    { label: "Raised", done: true, date: issue.raisedOn, by: issue.raisedBy },
    { label: "Assigned to contractor", done: true, date: issue.raisedOn, by: "Project Manager", note: issue.assignedTo },
    { label: "In progress", done: level >= 1, date: level >= 1 ? started : undefined, by: level >= 1 ? issue.assignedTo : undefined },
    { label: "Resolved by contractor", done: level >= 2, date: issue.resolvedOn, by: level >= 2 ? issue.assignedTo : undefined, note: level >= 2 ? "Photo uploaded" : undefined },
    { label: "Supervisor approved", done: level >= 3, date: issue.closedOn, by: level >= 3 ? "Supervisor" : undefined },
    { label: "Checker approved & closed", done: level >= 3, date: issue.closedOn, by: level >= 3 ? (issue.closedBy ?? "Quality Team") : undefined, note: level >= 3 ? "Approved" : undefined },
  ];
}
