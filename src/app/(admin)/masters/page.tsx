import { redirect } from "next/navigation";

// opening "/masters" shows the first sub-page
export default function MastersPage() {
  redirect("/masters/team");
}
