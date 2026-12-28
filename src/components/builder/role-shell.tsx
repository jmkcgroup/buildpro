"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { logout } from "@/app/login/actions";
import { cn } from "@/lib/utils";

export function RoleShell({ name, role, modules, children }: { name: string; role: string; modules: { key: string; name: string }[]; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = [{ href: "/my", name: "Dashboard" }, ...modules.map((m) => ({ href: `/my/${m.key}`, name: m.name }))];
  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-border bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted">{role}</p>
          </div>
          <button className="lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={20} /></button>
        </div>
        <nav className={cn("space-y-1 px-3 pb-4 lg:block", !open && "hidden")}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={cn("block rounded-lg px-3 py-2 text-sm font-medium", (l.href === "/my" ? path === l.href : path === l.href || path.startsWith(`${l.href}/`)) ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground")}>
              {l.name}
            </Link>
          ))}
          <form action={logout}><button className="px-3 py-2 text-sm text-muted hover:text-foreground">Sign out</button></form>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
