"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleCheck, Save } from "lucide-react";
import type { Project } from "@/types";
import { STAGES } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";

type Option = { id: string; name: string; trade?: string };

type Values = {
  name: string;
  area: string;
  stage: string;
  startDate: string;
  targetDate: string;
  budgetCr: string;
  manager: string;
  sites: string;
  contractorIds: string[];
};

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none transition-colors focus:border-primary";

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
  const e: Partial<Record<keyof Values, string>> = {};
  if (!v.name.trim()) e.name = "Project name is required";
  if (!v.area.trim()) e.area = "Area is required";
  if (!v.startDate) e.startDate = "Start date is required";
  if (!v.targetDate) e.targetDate = "Target date is required";
  else if (v.startDate && v.targetDate <= v.startDate) e.targetDate = "Target date must be after start date";
  if (!(Number(v.budgetCr) > 0)) e.budgetCr = "Enter a budget greater than 0";
  if (!(Number(v.sites) >= 1)) e.sites = "At least 1 site";
  if (!v.manager) e.manager = "Select a project manager";
  if (v.contractorIds.length === 0) e.contractorIds = "Select at least one contractor";
  return e;
}

// Add + Edit dono ke liye ek hi form. Backend nahi hai, isliye save sirf demo hai.
export function ProjectForm({
  project,
  managers,
  contractors,
  assignedContractorIds = [],
}: {
  project?: Project;
  managers: string[];
  contractors: Option[];
  assignedContractorIds?: string[];
}) {
  const [values, setValues] = useState<Values>({
    name: project?.name ?? "",
    area: project?.area ?? "",
    stage: project?.stage ?? STAGES[0].name,
    startDate: project?.startDate ?? "",
    targetDate: project?.targetDate ?? "",
    budgetCr: project ? String(project.budgetCr) : "",
    manager: project?.manager ?? "",
    sites: project ? String(project.sites) : "1",
    contractorIds: assignedContractorIds,
  });
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({});
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setSaved(false);
  };

  function toggleContractor(id: string) {
    set("contractorIds", values.contractorIds.includes(id) ? values.contractorIds.filter((c) => c !== id) : [...values.contractorIds, id]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setSaved(Object.keys(found).length === 0);
  }

  const backHref = project ? `/projects/${project.id}` : "/projects";

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Card>
        <CardTitle title="Project details" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project name" error={errors.name}>
            <input value={values.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Riverside Residency" className={inputClass} />
          </Field>
          <Field label="Area (Pune)" error={errors.area}>
            <input value={values.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Baner" className={inputClass} />
          </Field>
          <Field label="Current stage">
            <select value={values.stage} onChange={(e) => set("stage", e.target.value)} className={inputClass}>
              {STAGES.map((s) => (
                <option key={s.name} value={s.name}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Number of sites" error={errors.sites}>
            <input type="number" min={1} value={values.sites} onChange={(e) => set("sites", e.target.value)} className={inputClass} />
          </Field>
        </div>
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
      </Card>

      <Card>
        <CardTitle title="Team & contractors" />
        <Field label="Project manager" error={errors.manager} className="sm:max-w-sm">
          <select value={values.manager} onChange={(e) => set("manager", e.target.value)} className={inputClass}>
            <option value="">Select manager…</option>
            {managers.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </Field>

        <p className="mb-2 mt-5 text-sm font-medium">
          Contractors <span className="font-normal text-muted">· {values.contractorIds.length} selected</span>
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {contractors.map((c) => {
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
        {errors.contractorIds && <p className="mt-2 text-xs text-danger">{errors.contractorIds}</p>}
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {saved && (
          <p className="mr-auto flex items-center gap-1.5 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
            <CircleCheck size={16} /> Looks good! Demo only: the project will be saved once the backend is connected.
          </p>
        )}
        <Link href={backHref} className={buttonStyles("outline")}>Cancel</Link>
        <button type="submit" className={buttonStyles("primary")}>
          <Save size={16} /> {project ? "Save changes" : "Create project"}
        </button>
      </div>
    </form>
  );
}
