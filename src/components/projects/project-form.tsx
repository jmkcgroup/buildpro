"use client";

import Link from "next/link";
import { sendDoc } from "@/lib/allot";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSiteLoaded } from "@/lib/site-store";
import { saveSite } from "@/lib/backend-actions";
import { CircleCheck, Save } from "lucide-react";
import type { Project } from "@/types";
import { useMaster } from "@/lib/masters";
import { appConfig } from "@/lib/config";
import { InventoryFeed, useInventory } from "@/components/stock/inventory-feed";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useSiteTeam } from "./block-zones";
import { useSiteContractors } from "./add-menu";
import {
  ChecklistPicker, DocumentPicker, MaterialPlan, TeamRoles, inputClass, isSafetyRole,
  type ExtraPoint, type MaterialRow, type SiteDoc, type TeamPick,
} from "./site-plan-sections";
import {
  ApprovalList, BlockPlan, BudgetSplit, Err, GateSetup, Milestones, SiteInfoFields, WorkforcePlan,
  emptyPlan, validatePlan, type SitePlan,
} from "./site-plan-extra";

// Full plan of the site: saved in the "details" store along with the details
type Extras = { checklistIds: string[]; extraPoints: ExtraPoint[]; docs: SiteDoc[]; materials: MaterialRow[]; plan: SitePlan };
type SavedProject = Project & Partial<Extras>;

type Values = Extras & {
  name: string;
  area: string;
  startDate: string;
  targetDate: string;
  budgetCr: string;
  manager: string;
  contractorIds: string[];
  team: TeamPick;
  safetyTeam: TeamPick;
};

function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}

function validate(v: Values) {
  const e: Record<string, string> = validatePlan(v.plan, v.startDate, v.targetDate, v.budgetCr);
  if (!v.name.trim()) e.name = "Site name is required";
  // Everything else is optional: error only if a filled-in value is invalid
  if (v.startDate && v.targetDate && v.targetDate <= v.startDate) e.targetDate = "Target date must be after start date";
  if (v.budgetCr && Number(v.budgetCr) < 0) e.budgetCr = "Budget can't be negative";
  return e;
}

// Site team list -> role-wise pick (safety/quality roles kept separate)
function groupTeam(members: { name: string; role: string }[], safety: boolean) {
  const out: TeamPick = {};
  for (const m of members) if (isSafetyRole(m.role) === safety) (out[m.role] ??= []).push(m.name);
  return out;
}

// One form for both Add and Edit. Edit: fills from saved details + the site's team/contractor tabs.
// The form is built only after browser data has loaded (tick > 0), so it fills with the saved values.
export function ProjectForm({ project }: { project?: Project }) {
  // The feed brings the stock of the Stock Inventory dashboard (view only) and sends the new site's stock plan there
  return <InventoryFeed>{project ? <EditForm project={project} /> : <Form />}</InventoryFeed>;
}

function EditForm({ project }: { project: Project }) {
  const team = useSiteTeam(project);
  const contractorIds = useSiteContractors(project.id).map((c) => c.value);
  // the form keeps its own values, so build it only after the saved team and contractors have arrived
  const teamReady = useSiteLoaded("team", project.id);
  const contractorsReady = useSiteLoaded("contractors", project.id);
  if (!teamReady || !contractorsReady) return <p className="text-sm text-muted">Loading…</p>;
  return <Form project={project} team={team} contractorIds={contractorIds} />;
}

function Form({ project, team = [], contractorIds = [] }: { project?: SavedProject; team?: { id: string; name: string; role: string }[]; contractorIds?: string[] }) {
  const router = useRouter();
  const inventory = useInventory();
  const [stockMsg, setStockMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [contractorList] = useMaster("contractors");
  const [values, setValues] = useState<Values>({
    name: project?.name ?? "",
    area: project?.area ?? "",
    startDate: project?.startDate ?? "",
    targetDate: project?.targetDate ?? "",
    budgetCr: project ? String(project.budgetCr) : "",
    manager: project?.manager ?? "",
    contractorIds,
    team: groupTeam(team, false),
    safetyTeam: groupTeam(team, true),
    checklistIds: project?.checklistIds ?? [],
    extraPoints: project?.extraPoints ?? [],
    docs: project?.docs ?? [],
    materials: project?.materials ?? [],
    plan: { ...emptyPlan, ...project?.plan },
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setSaved(false);
  };
  const setPlan = (p: Partial<SitePlan>) => set("plan", { ...values.plan, ...p });

  function toggleContractor(id: string) {
    set("contractorIds", values.contractorIds.includes(id) ? values.contractorIds.filter((c) => c !== id) : [...values.contractorIds, id]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const ok = Object.keys(found).length === 0;
    setSaved(false);
    if (!ok) return;
    // Send the allotted files to their roles; a sent file is not sent again
    for (const d of values.docs) {
      if (!d.file || !d.role) continue;
      const error = await sendDoc({ site: values.name, role: d.role, title: `${d.category} - ${d.name}`, note: d.note ?? "" }, d.file);
      if (error) return setErrors({ docs: error });
      setValues((v) => ({ ...v, docs: v.docs.map((x) => (x === d ? { ...x, file: undefined } : x)) }));
    }
    setStockMsg(null);
    const { name, area, startDate, targetDate, manager, budgetCr, checklistIds, extraPoints, materials, plan } = values;
    const result = await saveSite(project?.id ?? null, {
      name, area, startDate, targetDate, manager, budgetCr, projectType: plan.projectType,
      extras: { checklistIds, extraPoints, materials, plan, docs: values.docs.map(({ file: _f, ...d }) => d) }, // eslint-disable-line @typescript-eslint/no-unused-vars -- files are not saved here
      blocks: plan.blocks.map((b, i) => ({ name: b.name?.trim() || `Block ${i + 1}`, floors: Number(b.floors) || 0 })),
      team: Object.entries({ ...values.team, ...values.safetyTeam }).flatMap(([role, names]) => names.map((name) => ({ name, role }))),
      contractorIds: values.contractorIds,
    });
    if (!result.ok) return setErrors({ save: result.error ?? "Could not save." });
    setSaved(true);
    // New site: send the material plan to the Stock Keeper (he checks, the Accountant bills, then it goes to the site)
    const wanted = materials.filter((m) => m.material && Number(m.qty) > 0).map((m) => ({ item: m.material, qty: Number(m.qty) }));
    if (!project && wanted.length > 0) {
      const r = await inventory.command("stock:plan", { siteName: name.trim(), items: wanted, note: "Stock plan of the new site", by: appConfig.currentUser.name });
      if (!r.ok) window.alert(`Site saved, but the stock plan was not sent: ${r.error ?? "try again"}`);
    }
    router.push(`/sites/${result.slug}`);
  }

  const backHref = project ? `/sites/${project.id}` : "/sites";

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Card>
        <CardTitle title="Site details" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Site name" error={errors.name}>
            <input value={values.name} onChange={(e) => set("name", e.target.value)} placeholder="Site name" className={inputClass} />
          </Field>
          <Field label="Area (Pune)" error={errors.area}>
            <input value={values.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Baner" className={inputClass} />
          </Field>
        </div>
        <SiteInfoFields plan={values.plan} onChange={setPlan} />
      </Card>

      <Card>
        <CardTitle title="Planning structure (blocks / towers)" />
        <BlockPlan plan={values.plan} onChange={setPlan} />
        <Err msg={errors.blocks} />
      </Card>

      <Card>
        <CardTitle title="Timeline & budget" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Start date" error={errors.startDate}>
            <input type="date" value={values.startDate} onChange={(e) => set("startDate", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Target date" error={errors.targetDate}>
            <input type="date" value={values.targetDate} onChange={(e) => set("targetDate", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Budget (₹ Crore)" error={errors.budgetCr}>
            <input type="number" min={0} step={0.1} value={values.budgetCr} onChange={(e) => set("budgetCr", e.target.value)} placeholder="e.g. 28.4" className={inputClass} />
          </Field>
        </div>
        <p className="mb-2 mt-5 text-sm font-medium">Stage milestones <span className="font-normal text-muted">· target completion date per stage</span></p>
        <Milestones plan={values.plan} onChange={setPlan} />
        <Err msg={errors.milestones} />
        <p className="mb-2 mt-5 text-sm font-medium">Budget split</p>
        <BudgetSplit plan={values.plan} onChange={setPlan} total={values.budgetCr} />
        <Err msg={errors.budget} />
      </Card>

      <Card>
        <CardTitle title="Approvals & permits" />
        <ApprovalList plan={values.plan} onChange={setPlan} />
        <Err msg={errors.approvals} />
      </Card>

      <Card>
        <CardTitle title="Team & contractors" />
        <p className="mb-2 text-sm font-medium">
          In-house team <span className="font-normal text-muted">· tick the roles to hire for this site, then pick people</span>
        </p>
        {/* The first Project Manager becomes the site's main manager */}
        <TeamRoles value={values.team} onChange={(t) => setValues((v) => ({ ...v, team: t, manager: t["Project Manager"]?.[0] ?? "" }))} />
        <Err msg={errors.manager} />

        <p className="mb-2 mt-5 text-sm font-medium">Safety & quality team</p>
        <TeamRoles safety value={values.safetyTeam} onChange={(t) => set("safetyTeam", t)} />

        <p className="mb-2 mt-5 text-sm font-medium">
          Contractors <span className="font-normal text-muted">· {values.contractorIds.length} selected</span>
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {contractorList.map((c) => {
            const on = values.contractorIds.includes(c.id);
            return (
              <button
                type="button"
                key={c.id}
                onClick={() => toggleContractor(c.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                  on ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-muted",
                )}
              >
                <span className={cn("h-4 w-4 shrink-0 rounded border", on ? "border-primary bg-primary" : "border-border")} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{c.name}</span>
                  <span className="block text-xs text-muted">{c.trade}</span>
                </span>
              </button>
            );
          })}
        </div>
        <Err msg={errors.contractorIds} />
      </Card>

      <Card>
        <CardTitle title="Checklists" />
        <ChecklistPicker
          ids={values.checklistIds}
          onIds={(v) => set("checklistIds", v)}
          points={values.extraPoints}
          onPoints={(v) => set("extraPoints", v)}
        />
      </Card>

      <Card>
        <CardTitle title="Documents & drawings" />
        <DocumentPicker docs={values.docs} onChange={(v) => set("docs", v)} />
        <Err msg={errors.docs} />
      </Card>

      <Card>
        <CardTitle title="Stock plan (total material needed)" />
        <MaterialPlan rows={values.materials} onChange={(v) => set("materials", v)} />
        <Err msg={errors.materials} />
        <p className="mt-3 text-xs text-muted">When you create the site, this plan goes to the Store Keeper. He checks the stock, the Accountant makes the bill, then the stock is sent to the site.</p>
        {stockMsg && <p className={cn("mt-2 text-sm", stockMsg.ok ? "text-success" : "text-danger")}>{stockMsg.text}</p>}
      </Card>

      <Card>
        <CardTitle title="Workforce plan" />
        <WorkforcePlan plan={values.plan} onChange={setPlan} />
        <Err msg={errors.workforce} />
      </Card>

      <Card>
        <CardTitle title="Gate & safety setup" />
        <GateSetup plan={values.plan} onChange={setPlan} />
        <Err msg={errors.contacts} />
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {errors.save && <p className="mr-auto text-sm text-danger">{errors.save}</p>}
        {saved && (
          <p className="mr-auto flex items-center gap-1.5 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
            <CircleCheck size={16} /> Saved.
          </p>
        )}
        {Object.keys(errors).some((k) => k !== "save") && <p className="mr-auto text-sm text-danger">Please fix the highlighted fields.</p>}
        <Link href={backHref} className={buttonStyles("outline")}>Cancel</Link>
        <button type="submit" className={buttonStyles("primary")}>
          <Save size={16} /> {project ? "Save changes" : "Create site"}
        </button>
      </div>
    </form>
  );
}
