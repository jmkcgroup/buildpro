import { redirect } from "next/navigation";

// Moved: the Superadmin now only views stock (Stock Inventory page)
export default function Page() { redirect("/stock-inventory"); }
