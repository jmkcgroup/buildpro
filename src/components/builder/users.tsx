"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import type { Role, Site, User } from "@/lib/builder-types";
import { check, Err, input, useSave } from "./ui";

type Form = Omit<User, "id" | "self"> & { id?: number; password: string; self?: boolean };
const blank: Form = { email: "", fullName: "", role: 0, blocked: false, projects: [], password: "", contractor: "" };

export function Users({ users, roles, sites, contractors }: { users: User[]; roles: Role[]; sites: Site[]; contractors: { id: string; name: string }[] }) {
  const { save, error, pending } = useSave();
  const [form, setForm] = useState<Form | null>(null);
  const roleName = (id: number) => roles.find((r) => r.id === id)?.name ?? "No role";
  return (
    <>
      <PageHeader title="Users" description="Create a login and set its role and sites." actions={<button className={buttonStyles("primary")} onClick={() => setForm(blank)}>+ New user</button>} />
      <Err text={error} />
      {form && (
        <Card className="mb-4">
          <form key={form.id ?? "new"} className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save("user", form, () => setForm(null)); }}>
            <input placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={input} />
            <input required type="email" placeholder="Email (used to sign in)" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />
            <input type="password" autoComplete="new-password" minLength={8} required={!form.id} placeholder={form.id ? "New password (leave empty to keep)" : "Password (8 characters or more)"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={input} />
            <select required aria-label="Role" disabled={form.self} value={form.role || ""} onChange={(e) => setForm({ ...form, role: Number(e.target.value) })} className={input}>
              <option value="">Role…</option>
              {roles.filter((r) => r.active || r.id === form.role).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            {roles.find((r) => r.id === form.role)?.type === "contractor" && (
              <select aria-label="Contractor" value={form.contractor} onChange={(e) => setForm({ ...form, contractor: e.target.value })} className={input}>
                <option value="">Contractor… (none: sees no records)</option>
                {contractors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <fieldset disabled={form.self} className="flex flex-wrap gap-4 text-sm sm:col-span-2">
              <legend className="mb-1 text-xs text-muted">Sites</legend>
              {sites.map((s) => (
                <label key={s.id} className="flex items-center gap-2">
                  <input type="checkbox" className={check} checked={form.projects.includes(s.id)} onChange={(e) => setForm({ ...form, projects: e.target.checked ? [...form.projects, s.id] : form.projects.filter((p) => p !== s.id) })} /> {s.name}
                </label>
              ))}
              <label className="flex items-center gap-2"><input type="checkbox" className={check} checked={form.blocked} onChange={(e) => setForm({ ...form, blocked: e.target.checked })} /> Block login</label>
            </fieldset>
            <div className="flex gap-2 sm:col-span-2">
              <button disabled={pending} className={buttonStyles("primary")}>Save</button>
              <button type="button" className={buttonStyles("outline")} onClick={() => setForm(null)}>Cancel</button>
            </div>
          </form>
        </Card>
      )}
      <Card>
        <div className="divide-y divide-border">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{u.fullName || u.email}{u.blocked && " (blocked)"}</p>
                <p className="truncate text-xs text-muted">{u.email} · {roleName(u.role)}</p>
              </div>
              <button className={buttonStyles("outline")} onClick={() => setForm({ ...u, password: "" })}>Edit</button>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
