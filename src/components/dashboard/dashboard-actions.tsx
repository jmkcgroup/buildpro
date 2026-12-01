"use client";

import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export function DashboardActions() {
  return (
    <div className="flex gap-2 print:hidden">
      {/* Abhi browser ka print / Save as PDF; asli export Step 9 (Reports) mein */}
      <button onClick={() => window.print()} className={buttonStyles("outline")}>
        <Download size={16} /> Export report
      </button>
      <Link href="/projects/new" className={buttonStyles("primary")}>
        <Plus size={16} /> New Project
      </Link>
    </div>
  );
}
