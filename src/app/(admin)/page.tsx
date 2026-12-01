import { redirect } from "next/navigation";

// "/" kholne par seedha dashboard
export default function Home() {
  redirect("/dashboard");
}
