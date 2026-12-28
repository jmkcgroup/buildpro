"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";

// Frame for the whole admin area: sidebar + header + page content.
export function AdminShell({ children, openIssues }: { children: React.ReactNode; openIssues?: number }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/* Keyboard users: pressing Tab jumps straight to the content */}
      <a href="#main" className="sr-only z-[200] rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Sidebar
        openIssues={openIssues}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setMobileOpen(true)} />
        <main id="main" tabIndex={-1} className="flex-1 p-4 outline-none sm:p-6">{children}</main>
      </div>
    </div>
  );
}
