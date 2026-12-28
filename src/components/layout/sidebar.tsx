"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { DashboardSwitcher } from "./dashboard-switcher";
import { navigation, isActivePath, activeChild, type NavItem } from "@/lib/navigation";
import { initialsOf, useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

type SidebarProps = {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  openIssues?: number;
};

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onMobileClose, openIssues }: SidebarProps) {
  const [s] = useSettings();
  return (
    <>
      {/* Mobile: dark overlay behind */}
      <div
        onClick={onMobileClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-all duration-300 print:hidden",
          "lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          collapsed && "lg:w-[72px]",
        )}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
            {initialsOf(s.shortName)}
          </div>
          <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
            <p className="truncate text-sm font-semibold">{s.shortName}</p>
            <DashboardSwitcher />
          </div>
          <button onClick={onMobileClose} aria-label="Close menu" className="text-muted lg:hidden">
            <X size={20} />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {navigation.map((group) => (
            <div key={group.title} className="mb-5">
              <p
                className={cn(
                  "mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted",
                  collapsed && "lg:invisible",
                )}
              >
                {group.title}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.href} item={item.href === "/issues" ? { ...item, badge: openIssues } : item} collapsed={collapsed} onNavigate={onMobileClose} />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* User + collapse */}
        <div className="shrink-0 border-t border-border p-3">
          <div className={cn("flex items-center gap-3 rounded-lg p-2", collapsed && "lg:justify-center")}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
              {initialsOf(s.userName)}
            </div>
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <p className="truncate text-sm font-medium">{s.userName}</p>
              <p className="truncate text-xs text-muted">{s.userRole}</p>
            </div>
          </div>
          <button
            onClick={onToggleCollapse}
            className="mt-1 hidden w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-muted hover:text-foreground lg:flex"
          >
            {collapsed ? <PanelLeftOpen size={18} className="mx-auto" /> : <PanelLeftClose size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const active = isActivePath(pathname, item.href);
  const [open, setOpen] = useState(active);
  const Icon = item.icon;

  const rowClass = cn(
    "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    active
      ? "bg-primary-soft text-primary"
      : "text-muted hover:bg-surface-muted hover:text-foreground",
    collapsed && "lg:justify-center lg:px-0",
  );

  const content = (
    <>
      {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-primary" />}
      <Icon size={18} className="shrink-0" />
      <span className={cn("flex-1 truncate text-left", collapsed && "lg:hidden")}>{item.label}</span>
      {item.badge !== undefined && (
        <span
          className={cn(
            "rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white",
            collapsed && "lg:absolute lg:right-1 lg:top-1",
          )}
        >
          {item.badge}
        </span>
      )}
      {item.children && (
        <ChevronDown
          size={16}
          className={cn("shrink-0 transition-transform", open && "rotate-180", collapsed && "lg:hidden")}
        />
      )}
    </>
  );
  // In collapsed mode, hovering over an icon shows its name
  const tooltip = collapsed ? item.label : undefined;

  // Item with a sub-menu (Masters)
  if (item.children) {
    return (
      <li>
        {collapsed ? (
          <Link href={item.children[0].href} onClick={onNavigate} title={tooltip} className={cn(rowClass, "hidden lg:flex")}>
            {content}
          </Link>
        ) : null}
        <button
          onClick={() => setOpen(!open)}
          className={cn(rowClass, collapsed && "lg:hidden")}
        >
          {content}
        </button>
        {open && (
          <ul className={cn("mt-0.5 space-y-0.5 border-l border-border pl-3 ml-5", collapsed && "lg:hidden")}>
            {item.children.map((child) => {
              const childActive = child === activeChild(pathname, item.children);
              return (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    onClick={onNavigate}
                    className={cn(
                      "block rounded-md px-3 py-1.5 text-sm transition-colors",
                      childActive ? "font-medium text-primary" : "text-muted hover:text-foreground",
                    )}
                  >
                    {child.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  }

  return (
    <li>
      <Link href={item.href} onClick={onNavigate} title={tooltip} className={rowClass}>
        {content}
      </Link>
    </li>
  );
}
