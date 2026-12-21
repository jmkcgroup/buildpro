import fs from "node:fs";
import path from "node:path";
import { connection } from "next/server";

// Shared store for all dashboards (demo): one JSON file next to the dashboard folders.
// ponytail: no auth / DB; the role comes from the dashboard. Replace with a real backend before production.

const FILE = path.join(process.cwd(), "..", ".flow-data.json");
const STEPS = ["Contractor", "Supervisor"]; // after these the raiser (Quality / Safety) approves and closes

type Proof = { src: string; type: "image" | "video"; lat: number; lng: number; at: string };
type Entry = { id: string; role: string; action: string; remark: string; at: string; proof: Proof };
type Issue = { id: string; title: string; site: string; stage: string; item?: string; source: string; step: number; resolved: boolean; pending?: string; history: Entry[] };
type Daily = Entry & { site: string; stage: string; activity: string; percent?: number; date?: string }; // date: day the work was done (YYYY-MM-DD), set for backdated reports
// A contractor asks the Project Manager to allow a report for an earlier day
type Backdate = { id: string; site: string; stage: string; activity: string; date: string; reason: string; status: "pending" | "approved" | "rejected" | "used"; at: string; decidedAt?: string; decision?: string };
// Stage checklist / approval state; its photos are kept in `media` and sent one by one
type Photo = { src: string };
type ReviewState = { decisions: Record<string, { photo?: Photo }>; updates: { photo?: Photo }[]; issues: { photo?: Photo; fixPhoto?: Photo }[] };
type Review = { project: string; stage: string; state: ReviewState };
type Db = { issues: Issue[]; daily: Daily[]; backdates?: Backdate[]; reviews?: Record<string, Review>; media?: Record<string, string> };

const read = (): Db => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { issues: [], daily: [] });
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, server local time
const dayOf = (d: Daily) => d.date ?? new Date(d.proof.at).toLocaleDateString("en-CA");
const fail = (error: string) => Response.json({ error }, { status: 400 });

export async function GET(req: Request) {
  await connection(); // always read the file fresh, never prerender
  const db = read();
  const entries: Entry[] = [...db.issues.flatMap((i) => i.history), ...db.daily];
  const media = new URL(req.url).searchParams.get("media");
  if (media) {
    const src = db.media?.[media] ?? entries.find((e) => e.id === media)?.proof.src;
    if (!src) return new Response(null, { status: 404 });
    const [head, data] = src.split(",");
    return new Response(Buffer.from(data, "base64"), { headers: { "Content-Type": head.slice(5).split(";")[0] } });
  }
  for (const e of entries) e.proof.src = ""; // media is loaded one by one
  delete db.media;
  return Response.json(db);
}

export async function POST(req: Request) {
  const b = await req.json();
  if (b.kind === "review") {
    if (!b.key || !b.project || !b.stage || !b.state) return fail("Review data is incomplete.");
    const db = read();
    const state: ReviewState = b.state;
    const photos = [...Object.values(state.decisions), ...state.updates, ...state.issues]
      .flatMap((x: { photo?: Photo; fixPhoto?: Photo }) => [x.photo, x.fixPhoto]);
    for (const photo of photos) {
      if (!photo?.src.startsWith("data:")) continue;
      const id = crypto.randomUUID();
      (db.media ??= {})[id] = photo.src;
      photo.src = `/api/flow?media=${id}`;
    }
    (db.reviews ??= {})[b.key] = { project: b.project, stage: b.stage, state };
    fs.writeFileSync(FILE, JSON.stringify(db));
    return Response.json({ ok: true });
  }
  if (b.kind === "backdate-request") {
    if (b.role !== "Contractor") return fail("Only the contractor can ask for a backdated report.");
    if (!b.site || !b.stage || !b.activity || !/^\d{4}-\d{2}-\d{2}$/.test(b.date ?? "")) return fail("Site, stage, step and date are required.");
    if (b.date >= today()) return fail("Pick an earlier date.");
    if (!String(b.reason ?? "").trim()) return fail("Write why the report was missed.");
    const db = read();
    const same = (x: { site: string; stage: string; activity: string; date: string }) => x.site === b.site && x.stage === b.stage && x.activity === b.activity && x.date === b.date;
    if (db.daily.some((d) => d.role === "Contractor" && same({ ...d, date: dayOf(d) }))) return fail("A report already exists for that date.");
    if ((db.backdates ?? []).some((x) => same(x) && (x.status === "pending" || x.status === "approved"))) return fail("This date is already requested.");
    (db.backdates ??= []).unshift({ id: crypto.randomUUID(), site: b.site, stage: b.stage, activity: b.activity, date: b.date, reason: String(b.reason).trim(), status: "pending", at: new Date().toISOString() });
    fs.writeFileSync(FILE, JSON.stringify(db));
    return Response.json({ ok: true });
  }
  if (b.kind === "backdate-decision") {
    if (b.role !== "Project Manager") return fail("Only the Project Manager can decide this.");
    const db = read();
    const req = db.backdates?.find((x) => x.id === b.id);
    if (!req || req.status !== "pending") return fail("Request not found or already decided.");
    if (!b.approve && !String(b.remark ?? "").trim()) return fail("Write the reason for rejecting.");
    req.status = b.approve ? "approved" : "rejected";
    req.decision = String(b.remark ?? "").trim();
    req.decidedAt = new Date().toISOString();
    fs.writeFileSync(FILE, JSON.stringify(db));
    return Response.json({ ok: true });
  }
  const p: Proof | undefined = b.proof;
  if (!p?.src?.startsWith("data:") || !p.at || typeof p.lat !== "number" || typeof p.lng !== "number") {
    return fail("Photo / video with location, date and time is required.");
  }
  const db = read();
  const entry: Entry = { id: crypto.randomUUID(), role: b.role, action: b.action, remark: b.remark ?? "", at: new Date().toISOString(), proof: p };

  if (b.kind === "daily") {
    // "Approved" / "Verified" / "Not OK" are checks, not reports
    if (b.role !== "Contractor" && !["Approved", "Verified", "Not OK"].includes(b.action)) return fail("Only the contractor can add a daily report.");
    if (!b.role || !b.site || !b.stage || !b.activity) return fail("Role, site, stage and step are required.");
    let date: string | undefined;
    if (b.role === "Contractor" && b.date && b.date !== today()) {
      // an earlier day is allowed only after the Project Manager approved that date
      const ok = db.backdates?.find((x) => x.status === "approved" && x.site === b.site && x.stage === b.stage && x.activity === b.activity && x.date === b.date);
      if (!ok) return fail("A report for an earlier date needs Project Manager approval.");
      ok.status = "used";
      date = b.date;
    }
    db.daily.unshift({ ...entry, site: b.site, stage: b.stage, activity: b.activity, date });
  } else if (b.kind === "raise") {
    if (b.role !== "Quality Engineer" && b.role !== "Safety Engineer") return fail("Only Quality and Safety engineers can raise an issue.");
    db.issues.unshift({
      id: b.id || `IS-${Date.now().toString(36).toUpperCase()}`, title: b.title, site: b.site, stage: b.stage, item: b.item,
      source: b.role, step: 0, resolved: false, history: [{ ...entry, action: "Raised" }],
    });
  } else {
    const issue = db.issues.find((i) => i.id === b.id);
    if (!issue) return fail("Issue not found.");
    if (b.action === "Pending") {
      if (issue.resolved) return fail("Issue is already resolved.");
      if (!entry.remark.trim()) return fail("Write why it is pending.");
      issue.pending = entry.remark.trim();
    } else if (b.action === "Reopen") {
      if (!issue.resolved) return fail("Only a resolved issue can be reopened.");
      if (b.role !== issue.source && !/Quality|Safety|Project Manager|Super Admin/.test(b.role)) return fail("Your role cannot reopen this issue.");
      if (!entry.remark.trim()) return fail("Write why you are reopening it.");
      issue.resolved = false;
      issue.step = 0;
    } else if (b.action === "Work started") {
      if (issue.resolved || issue.step !== 0 || b.role !== "Contractor") return fail("Only the contractor can start work on this issue.");
      delete issue.pending;
    } else if (b.action !== "Update") {
      const final = issue.step === STEPS.length;
      const myTurn = final
        ? b.role === issue.source || (!/Quality|Safety/.test(issue.source) && /Quality|Safety/.test(b.role))
        : b.role === STEPS[issue.step];
      if (issue.resolved || !myTurn) return fail("It is not your turn on this issue.");
      if (b.action === "Rejected") issue.step = 0; // problem again -> back to contractor
      else if (final) issue.resolved = true;
      else issue.step++;
      delete issue.pending;
    }
    issue.history.push(entry);
  }
  fs.writeFileSync(FILE, JSON.stringify(db));
  return Response.json({ ok: true });
}
