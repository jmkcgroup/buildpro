import { redirect } from "next/navigation";

// "/masters" kholne par pehla sub-page
export default function MastersPage() {
  redirect("/masters/users");
}
