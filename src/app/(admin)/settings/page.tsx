import { notFound } from "next/navigation";

// Page abhi bana nahi hai -> 404 dikhao.
export default function Page() {
  notFound();
}
