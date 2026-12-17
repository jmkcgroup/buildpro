"use client";

import { useCallback, useEffect, useState } from "react";
import { Item, STAGES, issueState, issueTone, type Daily, type Issue } from "@/components/flow-panel";
import { stageTint } from "@/lib/stages";

// Stage -> steps -> daily reports with photo / video proof (date, time, location).
// Same data in every dashboard (/api/flow).

export type Step = { name: string; done?: boolean; info?: string; reason?: string };
const day = (at: string) => new Date(at).toLocaleDateString("en-IN", { dateStyle: "medium" });
const title = (d: Daily) => `${d.role}${d.percent == null ? "" : ` · ${d.percent}% done`}${d.action === "Daily" ? "" : ` · ${d.action}`}`;

// "Project" matches all its blocks, and "Project · Block" also sees project-level entries
const sameSite = (a: string, b: string) => a === b || a.startsWith(`${b} · `) || b.startsWith(`${a} · `);

export function StageReports({ site, stage, steps, done }: { site: string; stage: string; steps?: Step[]; done?: boolean }) {
  const [data, setData] = useState<{ issues: Issue[]; daily: Daily[] }>({ issues: [], daily: [] });
  const load = useCallback(() => {
    fetch("/api/flow").then((r) => r.json()).then(setData).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    window.addEventListener("flow-saved", load);
    return () => { window.removeEventListener("focus", load); window.removeEventListener("flow-saved", load); };
  }, [load]);

  const daily = data.daily.filter((d) => d.stage === stage && sameSite(d.site, site)); // newest first
  const issues = data.issues.filter((i) => i.stage === stage && sameSite(i.site, site));
  const list: Step[] = steps ?? (STAGES[stage] ?? []).map((name) => ({ name, done }));
  // steps typed by hand in the daily form are shown too
  const extra = [...new Set(daily.map((d) => d.activity))].filter((a) => !list.some((s) => s.name === a));
  const count = (s: string) => issues.filter((i) => issueState(i) === s).length;
  // all issues of the stage done -> show whose approval is awaited / whether it is final
  const rows = approvalRows(list.map((s) => s.name), daily, issues, done ?? list.every((s) => s.done));
  const allDone = issues.length > 0 && count("Resolved") === issues.length;
  const next = rows.slice(1).find((r) => r.status !== "Approved");
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] text-muted">Click a step to see its daily reports and proof</p>
      {[...list, ...extra.map((name): Step => ({ name }))].map((s) => (
        <StepRow key={s.name} step={s} history={daily.filter((d) => d.activity === s.name)} onOpen={load} />
      ))}
      {allDone && (
        <p className="rounded-lg bg-success/10 p-2 text-xs font-medium text-success">
          All {issues.length} issues resolved · {next ? `Waiting for approval: ${next.role}` : "Final approval done"}
        </p>
      )}
      <ApprovalStatus rows={rows} />
      {issues.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-medium">Issues in this stage ({issues.length}) <span className="font-normal text-muted">· {count("Resolved")} resolved · {count("Pending")} pending · {count("Open")} open</span></p>
          {issues.map((i) => (
            <details key={i.id} className="rounded-lg p-2" style={stageTint(stage)}>
              <summary className="cursor-pointer text-xs">{i.id} · {i.title} <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] ${issueTone[issueState(i)]}`}>{issueState(i)}</span></summary>
              {!i.resolved && i.pending && <p className="mt-2 text-xs text-warning">Pending: {i.pending}</p>}
              <ul className="mt-2 space-y-3">{i.history.map((h) => <Item key={h.id} e={h} title={`${h.role} - ${h.action}`} />)}</ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

// Contractor reports the status -> Supervisor checks and approves -> Quality and Safety check.
// Every other role only views this.
const ENGINEERS = ["Quality Engineer", "Safety Engineer"];
type Row = { role: string; status: string; tone: string; by?: Daily | Issue["history"][number] };

function approvalRows(steps: string[], daily: Daily[], issues: Issue[], done: boolean): Row[] {
  const fresh = !daily.length && !issues.length; // old finished stage with nothing recorded
  const claim = daily.find((d) => d.role === "Contractor"); // newest first
  const contractor: Row = claim
    ? { role: "Contractor", status: `${claim.action}${claim.percent == null ? "" : ` · ${claim.percent}%`}`, tone: claim.action === "Problem" ? "text-danger" : "text-primary", by: claim }
    : { role: "Contractor", status: done && fresh ? "Completed" : "No report yet", tone: done && fresh ? "text-success" : "text-muted" };

  const checks = steps.map((s) => daily.find((d) => d.activity === s && d.role === "Supervisor"));
  const verified = checks.filter((c) => c?.action === "Verified").length;
  const rejected = checks.find((c) => c?.action === "Not OK");
  const supervisor: Row = rejected
    ? { role: "Supervisor", status: "Not OK", tone: "text-danger", by: rejected }
    : (done && fresh) || (steps.length > 0 && verified === steps.length)
      ? { role: "Supervisor", status: "Approved", tone: "text-success", by: checks[0] }
      : { role: "Supervisor", status: verified ? `${verified} of ${steps.length} steps checked` : "Pending", tone: "text-muted" };

  const engineers = ENGINEERS.map((role): Row => {
    if (issues.some((i) => i.source === role && !i.resolved)) return { role, status: "Issue open", tone: "text-danger" };
    const by = daily.find((d) => d.role === role && d.action === "Approved")
      ?? issues.flatMap((i) => i.history).find((h) => h.role === role && h.action === "Final resolved");
    return by || (done && fresh) ? { role, status: "Approved", tone: "text-success", by } : { role, status: "Pending", tone: "text-muted" };
  });
  return [contractor, supervisor, ...engineers];
}

function ApprovalStatus({ rows }: { rows: Row[] }) {
  return (
    <details className="rounded-lg border border-border bg-surface p-2">
      <summary className="cursor-pointer text-xs font-medium">Approval status</summary>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.role} className="border-l-2 border-border pl-3 text-xs">
            <p className="font-semibold">{r.role} · <span className={r.tone}>{r.status}</span></p>
            {r.by && <p className="text-muted">{day(r.by.at)}{r.by.remark && ` · ${r.by.remark.split("\n")[0]}`}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}

function StepRow({ step, history, onOpen }: { step: Step; history: Daily[]; onOpen: () => void }) {
  const latest = history.filter((d, i) => history.findIndex((x) => x.role === d.role) === i); // one per role
  const older = history.filter((d) => !latest.includes(d));
  const percent = history.find((d) => d.percent != null)?.percent;

  return (
    <details className="rounded-lg border border-border bg-surface" onToggle={(e) => { if (e.currentTarget.open) onOpen(); }}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-2 gap-y-0.5 px-3 py-2 text-sm">
        <span className={step.done ? "text-success" : "text-muted"}>{step.done ? "✓" : "○"}</span>
        <span className="flex-1">{step.name}</span>
        {step.info && <span className="text-xs text-muted">{step.info}</span>}
        <span className={`text-xs ${history.length ? "font-medium text-primary" : "text-muted"}`}>
          {history.length ? `${percent == null ? "" : `${percent}% · `}${history.length} report${history.length > 1 ? "s" : ""} · ${day(history[0].proof.at)}` : "No report yet"}
        </span>
        {step.reason && !step.done && <span className="w-full pl-5 text-xs text-danger">Pending: {step.reason}</span>}
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        {latest.length > 0 && (
          <>
            <p className="text-xs font-medium">Latest status of each role</p>
            <ul className="grid gap-3 sm:grid-cols-2">{latest.map((d) => <Item key={d.id} e={d} title={title(d)} />)}</ul>
          </>
        )}
        {older.length > 0 && (
          <details>
            <summary className="cursor-pointer text-xs font-medium">Earlier reports ({older.length})</summary>
            <ul className="mt-2 grid gap-3 sm:grid-cols-2">{older.map((d) => <Item key={d.id} e={d} title={title(d)} />)}</ul>
          </details>
        )}
        {!history.length && <p className="text-xs text-muted">No report yet</p>}
      </div>
    </details>
  );
}
