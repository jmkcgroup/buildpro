import type { Contract, ContractorSummary } from "@/types";
import { contractStatusMeta } from "@/lib/health";
import { formatDate } from "@/lib/stages";
import { cn } from "@/lib/utils";

// Contracts list: value, paid %, dates, status
export function ContractsTable({ contracts, contractors, projectNames }: { contracts: Contract[]; contractors: ContractorSummary[]; projectNames: Record<string, string> }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="bg-surface-muted text-left text-xs text-muted">
          <tr>
            {["Contract", "Contractor / Project", "Type", "Value", "Paid", "Period", "Status"].map((h) => (
              <th key={h} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {contracts.map((k) => {
            const paid = Math.round((k.paidLakh / k.valueLakh) * 100);
            const st = contractStatusMeta[k.status];
            return (
              <tr key={k.id}>
                <td className="px-4 py-3">
                  <p className="font-mono text-xs text-muted">{k.id}</p>
                  <p className="font-medium">{k.scope}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{contractors.find((c) => c.id === k.contractorId)?.name}</p>
                  <p className="text-xs text-muted">{projectNames[k.projectId]}</p>
                </td>
                <td className="px-4 py-3">{k.type}</td>
                <td className="px-4 py-3 tabular-nums">₹{k.valueLakh} L</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${paid}%` }} />
                    </div>
                    <span className="text-xs tabular-nums">{paid}%</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-muted">{formatDate(k.startDate)} – {formatDate(k.endDate)}</td>
                <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", st.badge)}>{st.label}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
