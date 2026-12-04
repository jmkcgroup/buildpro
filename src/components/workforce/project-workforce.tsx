"use client";

import { DoorOpen, HardHat, Star, UserRoundX, UserX } from "lucide-react";
import type { Project } from "@/types";
import { getAssignmentsByProject } from "@/data/contractors";
import { useContractorLookup } from "@/lib/masters";
import { gateActivity, gateEntriesFor, getReplacementsByProject, getWorkersByProject } from "@/data/workforce";
import { daysAgoText } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { useEditMode, useSiteItems } from "@/lib/site-store";
import { AddButton, EditList } from "@/components/projects/add-menu";
import { GateActivity } from "./gate-activity";
import { AttendanceTable } from "./attendance-table";

export function ProjectWorkforce({ project }: { project: Project }) {
  const workers = useSiteItems("workforce", project.id, getWorkersByProject(project.id));
  const assignments = getAssignmentsByProject(project.id);
  const replacements = getReplacementsByProject(project.id);
  const editMode = useEditMode();

  const present = workers.filter((w) => w.status !== "absent");
  const late = workers.filter((w) => w.status === "late").length;
  const absent = workers.length - present.length;
  const gate = gateEntriesFor(project.id);
  const getContractor = useContractorLookup();
  const contractorNames = Object.fromEntries(workers.map((w) => [w.contractorId, getContractor(w.contractorId).name]));

  const tiles = [
    { label: "Present today", value: present.length, sub: `${late} came late`, icon: HardHat, tone: "bg-success/10 text-success" },
    { label: "Absent", value: absent, sub: `of ${workers.length} assigned`, icon: UserX, tone: "bg-danger/10 text-danger" },
    { label: "Gate entries", value: gate, sub: `${gate - present.length} visitors / vehicles`, icon: DoorOpen, tone: "bg-info/10 text-info" },
    { label: "Replacements needed", value: replacements.length, sub: "requests open", icon: UserRoundX, tone: "bg-warning/10 text-warning" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex justify-end"><AddButton project={project} kind="workforce" /></div>
      {editMode && (
        <EditList project={project} kind="workforce" items={workers} label={(w) => `${w.name} · ${w.skill} · ${contractorNames[w.contractorId]}`} />
      )}

      {/* Tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}>
              <t.icon size={16} />
            </span>
            <p className="mt-3 text-2xl font-semibold">{t.value}</p>
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-0.5 text-[11px] text-muted">{t.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <GateActivity data={gateActivity(workers)} className="lg:col-span-2" />

        {/* Replacement requests */}
        <Card>
          <CardTitle title="Replacement Requests" />
          {replacements.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No open requests 🎉</p>
          ) : (
            <ul className="space-y-3">
              {replacements.map((r) => (
                <li key={r.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                    <UserRoundX size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{r.workerName}</p>
                    <p className="truncate text-xs text-muted">
                      {r.reason} · {getContractor(r.contractorId).name}
                    </p>
                    <p className="text-[11px] text-muted">{daysAgoText(r.raisedOn)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Contractors */}
      <Card className="p-0">
        <div className="px-5 pt-5">
          <CardTitle title="Contractors on this Site" action={<span className="text-xs text-muted">{assignments.length} contractors</span>} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-y border-border bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Contractor</th>
                <th className="px-5 py-2.5 font-medium">Workers today</th>
                <th className="px-5 py-2.5 text-right font-medium">Wages today</th>
                <th className="px-5 py-2.5 font-medium">Rating</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {assignments.map((a) => {
                const c = getContractor(a.contractorId);
                const crew = workers.filter((w) => w.contractorId === a.contractorId);
                const here = crew.filter((w) => w.status !== "absent").length;
                const wages = crew.reduce((s, w) => s + w.wage, 0);
                return (
                  <tr key={a.contractorId}>
                    <td className="px-5 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted">{c.trade}</p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted">
                          <div className="h-full rounded-full bg-success" style={{ width: `${(here / crew.length) * 100}%` }} />
                        </div>
                        <span className="text-xs font-medium tabular-nums">{here}/{crew.length}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">₹{wages.toLocaleString("en-IN")}</td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-1 text-xs">
                        <Star size={13} className="fill-warning text-warning" /> {c.rating.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          a.behindSchedule ? "bg-danger/10 text-danger" : "bg-success/10 text-success",
                        )}
                      >
                        {a.behindSchedule ? "Behind schedule" : "On schedule"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <AttendanceTable workers={workers} contractorNames={contractorNames} />
    </div>
  );
}
