"use client";

import { projects } from "@/data/projects";
import { canAct, fmtDT, roleLabel, statusMeta, waitingText, type Role, type StockRequest } from "@/lib/stock-flow";
import { cn } from "@/lib/utils";
import { Empty, td, th, tableWrap } from "./ui";

export const siteName = (id: string) => projects.find((p) => p.id === id)?.name ?? id;

export function RequestTable({ rows, role, onOpen, empty = "No requests here." }: { rows: StockRequest[]; role: Role; onOpen: (id: string) => void; empty?: string }) {
  return (
    <div className={tableWrap}>
      {rows.length === 0 ? (
        <Empty text={empty} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className={th}>Request</th>
                <th className={th}>Site</th>
                <th className={th}>Material</th>
                <th className={th}>Requested by</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => {
                const mine = canAct(r, role);
                return (
                  <tr key={r.id} onClick={() => onOpen(r.id)} className="cursor-pointer hover:bg-surface-muted">
                    <td className={td}>
                      <p className="font-mono text-xs">{r.id}</p>
                      <p className="text-xs text-muted">{fmtDT(r.createdAt)}</p>
                    </td>
                    <td className={td}>{siteName(r.siteId)}</td>
                    <td className={td}>
                      <p className="font-medium tabular-nums">{r.qty} {r.unit} · {r.item}</p>
                      <p className="text-xs text-muted">{r.reasonType}{r.urgency !== "Normal" && ` · ${r.urgency}`}</p>
                    </td>
                    <td className={td}>
                      {r.requestedBy}
                      <p className="text-xs text-muted">{roleLabel(r.requesterRole)}</p>
                    </td>
                    <td className={td}>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", statusMeta[r.status].badge)}>{waitingText(r)}</span>
                      {mine && <p className="mt-1 text-[11px] font-medium text-primary">Needs your action</p>}
                      {r.overLimit && <p className="mt-1 text-[11px] text-danger">Over site limit</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
