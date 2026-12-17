// Dummy checklists: only 2 examples per project (project tab, dashboard alert
// and the Safety & Quality page read from here).
import type { Checklist, Project } from "@/types";


export const checklists: Checklist[] = [
  {"id":"CL-301","projectId":"sunrise","projectName":"Sunrise Enclave","title":"Quality Checklist – Floor Finishing","type":"quality","stage":"Floor Finishing","location":"Block A, 3rd floor","items":[{"text":"Tile laying as per specification","result":"ok"},{"text":"Grout & level check","result":"ok"},{"text":"Surface finish & alignment","result":"ok"},{"text":"Waterproofing (bathroom)","result":"pending"}],"status":"pending","submittedBy":"Rahul Pawar","submittedOn":"2026-12-16"},
  {"id":"CL-302","projectId":"sunrise","projectName":"Sunrise Enclave","title":"Daily Site Safety Walk","type":"safety","stage":"Floor Finishing","location":"Block A, 1st floor","items":[{"text":"Workers wearing helmets & shoes","result":"ok"},{"text":"Safety nets installed","result":"ok"},{"text":"First aid kit available","result":"ok"},{"text":"Fire extinguishers checked","result":"ok"}],"status":"approved","submittedBy":"Pooja Bhosale","submittedOn":"2026-12-15"},
  {"id":"CL-303","projectId":"metro","projectName":"Metro Business Park","title":"Electrical Installation Check","type":"quality","stage":"Electricals","location":"Block A, 5th floor","items":[{"text":"Conduit routing as per drawing","result":"ok"},{"text":"DB earthing done","result":"ok"},{"text":"Wire gauge verified","result":"not-ok"},{"text":"Insulation resistance test","result":"not-ok"},{"text":"Switch board heights checked","result":"pending"}],"status":"rejected","submittedBy":"Suresh Iyer","submittedOn":"2026-12-11","remarks":"Rework required: 2 items failed inspection."},
  {"id":"CL-304","projectId":"metro","projectName":"Metro Business Park","title":"Scaffolding Safety Check","type":"safety","stage":"Electricals","location":"Block A, 2nd floor","items":[{"text":"Base plates & sole boards","result":"ok"},{"text":"Guard rails fixed","result":"ok"},{"text":"Inspection tag updated","result":"pending"}],"status":"in-progress","submittedBy":"Arjun Rao","submittedOn":"2026-12-17"},
  {"id":"CL-305","projectId":"greenview","projectName":"Green View Heights","title":"Column Casting Check","type":"quality","stage":"RCC","location":"Block A, 1st floor","items":[{"text":"Rebar spacing & cover","result":"ok"},{"text":"Shuttering alignment","result":"ok"},{"text":"Cube samples taken","result":"ok"}],"status":"pending","submittedBy":"Suresh Iyer","submittedOn":"2026-12-16"},
  {"id":"CL-306","projectId":"greenview","projectName":"Green View Heights","title":"Excavation Safety Check","type":"safety","stage":"RCC","location":"Block A, Ground floor","items":[{"text":"Barricading around pit","result":"ok"},{"text":"Access ladder secured","result":"ok"},{"text":"Shoring in place","result":"ok"}],"status":"approved","submittedBy":"Kavita More","submittedOn":"2026-09-10"},
];

export function getChecklistsByProject(projectId: string) {
  return checklists.filter((c) => c.projectId === projectId);
}

export function pendingChecklistCount(project?: Project) {
  return checklists.filter((c) => c.status === "pending" && (!project || c.projectId === project.id)).length;
}
