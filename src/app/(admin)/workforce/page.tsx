import type { Metadata } from "next";
import { Clock, DoorOpen, HardHat, UserRoundX, UserX } from "lucide-react";
import { contractors, getContractor } from "@/data/contractors";
import { projects } from "@/data/projects";
import { gateActivity, gateEntriesFor, presentCount, replacementRequests, workers } from "@/data/workforce";
import { daysAgoText } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { GateActivity } from "@/components/workforce/gate-activity";
import { AttendanceTable } from "@/components/workforce/attendance-table";

export const metadata: Metadata = { title: "Workforce & Gate Pass" };

export default function WorkforcePage() {
  const present = presentCount();
  const late = workers.filter((w) => w.status === "late").length;
  const absent = workers.length - present;
  const gate = gateEntriesFor();
  const projectName = Object.fromEntries(projects.map((p) => [p.id, p.name]));

  const tiles = [
    { label: "Present today", value: present, sub: `of ${workers.length} assigned`, icon: HardHat, tone: "bg-success/10 text-success" },
    { label: "Came late", value: late, sub: "after 9:15 AM", icon: Clock, tone: "bg-warning/10 text-warning" },
    { label: "Absent", value: absent, sub: `${Math.round((absent / workers.length) * 100)}% of workforce`, icon: UserX, tone: "bg-danger/10 text-danger" },
    { label: "Gate entries", value: gate, sub: `${gate - present} visitors / vehicles`, icon: DoorOpen, tone: "bg-info/10 text-info" },
    { label: "Replacements", value: replacementRequests.length, sub: "requests open", icon: UserRoundX, tone: "bg-primary/10 text-primary" },
  ];

  // Project-wise attendance % (sabse kam upar)
  const byProject = projects
    .map((p) => {
      const list = workers.filter((w) => w.projectId === p.id);
      const here = list.filter((w) => w.status !== "absent").length;
      return { id: p.id, name: p.name, here, total: list.length, pct: Math.round((here / list.length) * 100) };
    })
    .sort((a, b) => a.pct - b.pct);

  return (
    <>
      <PageHeader title="Workforce & Gate Pass" description="Today's attendance and gate movement across every site." />

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-2xl border border-border bg-surface p-4">
              <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.tone)}>
                <t.icon size={16} />
              </span>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{t.value.toLocaleString("en-IN")}</p>
              <p className="text-xs text-muted">{t.label}</p>
              <p className="mt-0.5 text-[11px] text-muted">{t.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <GateActivity data={gateActivity(workers)} className="lg:col-span-2" />

          <Card>
            <CardTitle title="Attendance by project" />
            <ul className="space-y-3">
              {byProject.map((r) => (
                <li key={r.id} className="text-sm">
                  <div className="flex justify-between">
                    <span className="truncate">{r.name}</span>
                    <span className="text-xs tabular-nums text-muted">{r.here}/{r.total}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={cn("h-full rounded-full", r.pct < 90 ? "bg-warning" : "bg-success")}
                      style={{ width: `${r.pct}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <AttendanceTable
            workers={workers}
            contractorNames={Object.fromEntries(contractors.map((c) => [c.id, c.name]))}
            projectOptions={projects.map((p) => ({ id: p.id, name: p.name }))}
          />

          <Card className="self-start">
            <CardTitle title="Replacement Requests" action={<span className="text-xs text-muted">{replacementRequests.length} open</span>} />
            <ul className="max-h-[560px] space-y-3 overflow-y-auto">
              {replacementRequests.map((r) => (
                <li key={r.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                    <UserRoundX size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{r.workerName}</p>
                    <p className="truncate text-xs text-muted">{r.reason} · {getContractor(r.contractorId).name}</p>
                    <p className="text-[11px] text-muted">{projectName[r.projectId]} · {daysAgoText(r.raisedOn)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
