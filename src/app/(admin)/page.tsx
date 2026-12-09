import { redirect } from "next/navigation";

// opening "/" goes straight to the dashboard
export default function Home() {
  redirect("/dashboard");
}
