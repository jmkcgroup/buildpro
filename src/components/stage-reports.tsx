"use client";

import { useCallback, useEffect, useState } from "react";
import { Capture, Item, STAGES, issueState, issueTone, type Daily, type Issue, type Proof } from "@/components/flow-panel";
import { ProofView, type PhotoProof } from "@/components/camera-proof";
import { stageTint } from "@/lib/stages";

// Stage -> steps -> daily reports with photo / video proof (date, time, location).
// Same data in every dashboard (/api/flow).

export type Step = { name: string; done?: boolean; info?: string; reason?: string };
export type Approval = { role: string; name: string; status: string; date?: string; note?: string };
type Review = {
  project: string; stage: string;
  state: {
    decisions: Record<string, { status: string; by: string; date: string; reason?: string; photo?: PhotoProof }>;
    updates: { role: string; text: string; date: string; photo?: PhotoProof }[];
    issues: { id: string; title: string; role: string; resolved?: boolean; photo?: PhotoProof; fixPhoto?: PhotoProof }[];
  };
};
const CHAIN = ["Supervisor", "Junior Engineer", "Senior Engineer", "Assistant Project Manager", "Project Manager", "Super Admin"];
const tone: Record<string, string> = { approved: "text-success", rejected: "text-danger", pending: "text-muted" };

const STATUSES = ["Work in progress", "Completed", "Problem"];
const field = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm";
const btn = "rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-40";
const main = "rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-40";
const day = (at: string) => new Date(at).toLocaleDateString("en-IN", { dateStyle: "medium" });
const title = (d: Daily) => `${d.role}${d.percent == null ? "" : ` · ${d.percent}% done`}${d.action === "Daily" ? "" : ` · ${d.action}`}`;

// "Project" matches all its blocks, and "Project · Block" also sees project-level entries
const sameSite = (a: string, b: string) => a === b || a.startsWith(`${b} · `) || b.startsWith(`${a} · `);

export function StageReports({ site, stage, steps, done, roles, approvals }: { site: string; stage: string; steps?: Step[]; done?: boolean; roles: string[]; approvals?: Approval[] }) {
  const [data, setData] = useState<{ issues: Issue[]; daily: Daily[]; reviews?: Record<string, Review> }>({ issues: [], daily: [] });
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
  const review = Object.values(data.reviews ?? {}).find((r) => r.stage === stage && sameSite(r.project, site));
  const count = (s: string) => issues.filter((i) => issueState(i) === s).length;
  // all issues of the stage done -> show whose approval is awaited / whether it is final
  const total = issues.length + (review?.state.issues.length ?? 0);
  const allDone = total > 0 && count("Resolved") === issues.length && (review?.state.issues.every((i) => i.resolved) ?? true);
  const finalDone = review?.state.decisions["Super Admin"]?.status === "approved";
  const nextRole = CHAIN.find((r) => (review?.state.decisions[r]?.status ?? approvals?.find((a) => a.role === r)?.status) !== "approved");

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] text-muted">Click a step to see its daily reports and proof</p>
      {[...list, ...extra.map((name): Step => ({ name }))].map((s) => (
        <StepRow key={s.name} step={s} history={daily.filter((d) => d.activity === s.name)} site={site} stage={stage} roles={roles} onOpen={load} />
      ))}
      {approvals && allDone && (
        <p className="rounded-lg bg-success/10 p-2 text-xs font-medium text-success">
          All {total} issues resolved · {finalDone || !nextRole ? "Final approval done" : `Waiting for approval: ${nextRole}`}
        </p>
      )}
      {approvals && <ApprovalStatus approvals={approvals} review={review} />}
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

function ApprovalStatus({ approvals, review }: { approvals: Approval[]; review?: Review }) {
  const { decisions = {}, updates = [], issues = [] } = review?.state ?? {};
  return (
    <details className="rounded-lg border border-border bg-surface p-2">
      <summary className="cursor-pointer text-xs font-medium">Approval status of each role ({Object.keys(decisions).length} with new decision)</summary>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {CHAIN.map((role) => {
          const d = decisions[role];
          const seed = approvals.find((a) => a.role === role);
          const status = d?.status ?? seed?.status ?? "pending";
          const reason = d ? d.reason : seed?.note;
          const date = d?.date ?? seed?.date;
          return (
            <li key={role} className="space-y-1 border-l-2 border-border pl-3 text-xs">
              <p className="font-semibold">{role} · <span className={`capitalize ${tone[status]}`}>{status}</span></p>
              {(d || seed) && <p className="text-muted">{d?.by ?? seed?.name}{date && ` · ${day(date)}`}</p>}
              {reason && <p>{reason}</p>}
              {d?.photo ? <ProofView proof={d.photo} /> : <p className="text-muted">No photo proof</p>}
              {updates.filter((u) => u.role === role).map((u, i) => (
                <div key={i} className="space-y-1"><p>Update: {u.text}</p><ProofView proof={u.photo} /></div>
              ))}
              {issues.filter((x) => x.role === role).map((x) => (
                <div key={x.id} className="space-y-1 rounded-md p-2" style={stageTint(review!.stage)}>
                  <p className="text-danger">{x.id} · {x.title}{x.resolved && " (resolved)"}</p>
                  <ProofView proof={x.photo} label="Issue photo" />
                  <ProofView proof={x.fixPhoto} label="Fix proof" />
                </div>
              ))}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function StepRow({ step, history, site, stage, roles, onOpen }: { step: Step; history: Daily[]; site: string; stage: string; roles: string[]; onOpen: () => void }) {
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
        <ReportForm site={site} stage={stage} activity={step.name} roles={roles} />
      </div>
    </details>
  );
}

function ReportForm({ site, stage, activity, roles }: { site: string; stage: string; activity: string; roles: string[] }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState(roles[0]);
  const [status, setStatus] = useState(STATUSES[0]);
  const [percent, setPercent] = useState("");
  const [remark, setRemark] = useState("");
  const [proof, setProof] = useState<Proof | null>(null);
  const [msg, setMsg] = useState("");
  const contractor = role === "Contractor";

  if (!open) return <button type="button" className={btn} onClick={() => setOpen(true)}>+ Add today&apos;s report</button>;

  async function save() {
    const res = await fetch("/api/flow", { method: "POST", body: JSON.stringify({ kind: "daily", action: status, role, site, stage, activity, percent, remark, proof }) });
    if (!res.ok) return setMsg((await res.json().catch(() => null))?.error ?? "Could not save.");
    setOpen(false);
    setProof(null);
    setRemark("");
    setPercent("");
    setMsg("");
    window.dispatchEvent(new Event("flow-saved"));
  }

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      {roles.length > 1
        ? <select className={field} value={role} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <option key={r}>{r}</option>)}</select>
        : <p className="text-xs text-muted">Reporting as: {role}</p>}
      <select className={field} value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      {contractor && <input className={field} type="number" min={0} max={100} placeholder="Work done %" value={percent} onChange={(e) => setPercent(e.target.value)} />}
      <input className={field} placeholder="Remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
      <Capture value={proof} onChange={setProof} />
      {msg && <p className="text-xs text-danger">{msg}</p>}
      <div className="flex gap-2">
        <button type="button" className={main} disabled={!proof || (contractor && !percent)} onClick={save}>Save report</button>
        <button type="button" className={btn} onClick={() => { setOpen(false); setProof(null); }}>Cancel</button>
      </div>
    </div>
  );
}
