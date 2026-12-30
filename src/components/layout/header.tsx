"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, Search, Settings, User } from "lucide-react";
import { appConfig } from "@/lib/config";
import { initialsOf, useNotifyPrefs, useSettings } from "@/lib/settings";
import { getBreadcrumb, type Crumb } from "@/lib/navigation";
import { useDismiss } from "@/lib/use-dismiss";
import { cn } from "@/lib/utils";
import type { Notification } from "@/data/notifications";
import { getNotifications } from "@/lib/app-actions";
import { useSites } from "@/lib/use-sites";
import { logout } from "@/app/login/actions";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CommandPalette } from "./command-palette";

// "/sites/<id>/..." -> [the site's name]
function projectCrumb(pathname: string, sites: { slug: string; name: string }[]): Crumb[] {
  const id = pathname.match(/^\/sites\/([^/]+)/)?.[1];
  if (!id) return [];
  if (id === "new") return [{ label: "New Site", href: "/sites/new" }];
  const project = sites.find((x) => x.slug === id);
  return project ? [{ label: project.name, href: `/sites/${id}` }] : [];
}

const dotColor: Record<Notification["type"], string> = {
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-info",
  success: "bg-success",
};

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const sites = useSites();
  const crumbs = [...getBreadcrumb(pathname), ...projectCrumb(pathname, sites)];
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = () => setSearchOpen(false);

  // Ctrl+K / Cmd+K opens search
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 print:hidden flex h-16 shrink-0 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur sm:px-6">
      <button onClick={onMenuClick} aria-label="Open menu" className="-ml-1 rounded-lg p-1.5 text-muted hover:bg-surface-muted lg:hidden">
        <Menu size={20} />
      </button>

      {/* Breadcrumb */}
      <nav className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1;
          return (
            <span key={crumb.href + crumb.label} className={cn("flex items-center gap-1.5", !last && "hidden sm:flex")}>
              {last ? (
                <span className="truncate font-semibold" aria-current="page">{crumb.label}</span>
              ) : (
                <Link href={crumb.href} className="truncate text-muted transition-colors hover:text-foreground hover:underline">{crumb.label}</Link>
              )}
              {!last && <ChevronRight size={14} className="text-muted" />}
            </span>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        {/* Search */}
        <button
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface-muted px-3 text-sm text-muted transition-colors hover:text-foreground md:w-64"
        >
          <Search size={16} />
          <span className="hidden flex-1 text-left md:inline">Search...</span>
          <kbd className="hidden rounded border border-border bg-surface px-1.5 text-[10px] md:inline">Ctrl K</kbd>
        </button>

        <ThemeToggle />
        <NotificationsMenu />
        <ProfileMenu />
      </div>

      {searchOpen && <CommandPalette onClose={closeSearch} />}
    </header>
  );
}

function NotificationsMenu() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  useEffect(() => { getNotifications().then(setNotifications).catch(() => {}); }, []);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(ref, open, close);
  const [prefs] = useNotifyPrefs();
  const list = notifications.filter((n) => prefs[n.category]);
  const unreadCount = list.filter((n) => n.unread).length;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-surface" />}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">{unreadCount} new</span>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">No notifications</li>}
            {list.map((n) => (
              <li key={n.id} className={cn("flex gap-3 border-b border-border px-4 py-3 last:border-0", n.unread && "bg-surface-muted")}>
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", dotColor[n.type])} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="truncate text-xs text-muted">{n.detail}</p>
                  <p className="mt-1 text-[11px] text-muted">{n.time}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/issues" onClick={close} className="block border-t border-border py-2.5 text-center text-sm font-medium text-primary hover:bg-surface-muted">
            View all
          </Link>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(ref, open, close);
  const [s] = useSettings();
  const user = { name: s.userName, role: s.userRole, initials: initialsOf(s.userName) };

  const itemClass = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-surface-muted";

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Account menu" className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-surface-muted">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
          {user.initials}
        </span>
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-sm font-medium">{user.name}</span>
          <span className="block text-xs text-muted">{user.role}</span>
        </span>
        <ChevronDown size={16} className="hidden text-muted lg:block" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
          <div className="px-3 py-2">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted">{user.role} · {appConfig.dashboardTitle}</p>
          </div>
          <div className="my-1 border-t border-border" />
          <Link href="/settings" onClick={close} className={itemClass}><User size={16} /> My Profile</Link>
          <Link href="/settings" onClick={close} className={itemClass}><Settings size={16} /> Settings</Link>
          <div className="my-1 border-t border-border" />
          <button onClick={() => logout()} className={cn(itemClass, "text-danger")}><LogOut size={16} /> Logout</button>
        </div>
      )}
    </div>
  );
}
