import { redirect } from "next/navigation";

// Checklists are now in Masters.
export default function Page() {
  redirect("/masters/checklist-templates");
}
