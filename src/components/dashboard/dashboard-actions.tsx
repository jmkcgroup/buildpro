"use client";

import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export function DashboardActions() {
  return (
    <div className="flex gap-2 print:hidden">
      {/* For now browser print / Save as PDF; real export comes in Step 9 (Reports) */}
      <button onClick={() => window.print()} className={buttonStyles("outline")}>
        <Download size={16} /> Export report
      </button>
      <Link href="/sites/new" className={buttonStyles("primary")}>
        <Plus size={16} /> New Site
      </Link>
    </div>
  );
}
