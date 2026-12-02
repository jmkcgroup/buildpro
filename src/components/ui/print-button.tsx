"use client";

import { Printer } from "lucide-react";
import { buttonStyles } from "./button";

// Browser ka Print / Save as PDF. Sidebar, header, tabs print mein chhup jaate hain (print:hidden).
export function PrintButton({ label = "Export / Print" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className={buttonStyles("outline", "print:hidden")}>
      <Printer size={16} /> {label}
    </button>
  );
}
