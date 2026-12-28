"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import type { Role } from "@/lib/builder-types";
import { check, Err, input, useSave } from "./ui";

export function Roles({ roles }: { roles: Role[] }) {
  const { save, error, pending } = useSave();
  const [form, setForm] = useState<{ id?: number; name: string; active: boolean; copyFrom?: number } | null>(null);
  return (
    <>
      <PageHeader
        title="Login Roles"
        description="Roles people log in with. (Team Roles is the separate list for in-house team members.)"
        actions={<button className={buttonStyles("primary")} onClick={() => setForm({ name: "", active: true })}>+ New role</button>}
      />
      <Err text={error} />
      {form && (
        <Card className="mb-4">
          <form className="flex flex-wrap items-center gap-3" onSubmit={(e) => { e.preventDefault(); save("role", form, () => setForm(null)); }}>
            <input autoFocus required placeholder="Role name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${input} max-w-xs`} />
            {form.copyFrom !== undefined && <span className="text-sm text-muted">Copies the module permissions of {roles.find((r) => r.id === form.copyFrom)?.name}</span>}
            {form.id && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className={check} checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>}
            <button disabled={pending} className={buttonStyles("primary")}>Save</button>
            <button type="button" className={buttonStyles("outline")} onClick={() => setForm(null)}>Cancel</button>
          </form>
        </Card>
      )}
      <Card>
        <div className="divide-y divide-border">
          {roles.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className="text-sm font-medium">{r.name}{!r.active && " (disabled)"}</p>
                <p className="text-xs text-muted">{r.custom ? "Custom role" : "Built-in role"}</p>
              </div>
              <div className="flex gap-2">
                {r.custom && <button className={buttonStyles("outline")} onClick={() => setForm({ id: r.id, name: r.name, active: r.active })}>Rename / disable</button>}
                {r.type !== "superadmin" && <button className={buttonStyles("outline")} onClick={() => setForm({ name: `${r.name} copy`, active: true, copyFrom: r.id })}>Duplicate</button>}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
