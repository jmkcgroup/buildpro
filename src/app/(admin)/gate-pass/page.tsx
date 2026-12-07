import type { Metadata } from "next";
import { GatePassView } from "@/components/gate-pass/gate-pass-view";

export const metadata: Metadata = { title: "Gate Pass" };

export default function GatePassPage() {
  return <GatePassView />;
}
