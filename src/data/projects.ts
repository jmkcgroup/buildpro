// Dummy projects (only 2 examples). The dashboard reads from here too.
// Once the backend exists, this will come from the API.
import type { Project } from "@/types";

export const projects: Project[] = [
  {"id":"sunrise","name":"Sunrise Enclave","area":"Wakad","stage":"Floor Finishing","progress":52,"stageProgress":45,"health":"at-risk","lat":18.598,"lng":73.762,"manager":"Amit Sharma","budgetCr":32,"startDate":"2026-03-01","targetDate":"2027-08-31","openIssues":2,"sites":1,"contractors":2},
  {"id":"metro","name":"Metro Business Park","area":"Baner","stage":"Electricals","progress":68,"stageProgress":50,"health":"delayed","lat":18.559,"lng":73.786,"manager":"Priya Kulkarni","budgetCr":54,"startDate":"2025-09-01","targetDate":"2027-04-30","openIssues":2,"sites":1,"contractors":2},
  {"id":"greenview","name":"Green View Heights","area":"Kharadi","stage":"RCC","progress":14,"stageProgress":40,"health":"on-track","lat":18.551,"lng":73.947,"manager":"Sneha Kulkarni","budgetCr":21,"startDate":"2026-09-01","targetDate":"2028-03-31","openIssues":1,"sites":1,"contractors":1},
];

export function getProject(id: string) {
  return projects.find((p) => p.id === id);
}
