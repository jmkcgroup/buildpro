import {
  LayoutDashboard, ChartColumn, Building2, CircleAlert, ShieldCheck, FileText,
  Handshake, HardHat, Database, Settings, Users, ListChecks, ClipboardList, Tags,
  BadgeCheck, Wrench, Boxes, Package, FileCheck, PackageCheck, Warehouse, Receipt, DoorOpen, ScanEye,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  children?: { label: string; href: string; icon: LucideIcon }[];
};

export type NavGroup = { title: string; items: NavItem[] };

// Sidebar menu. To add a new page, add an item here.
export const navigation: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Reports & Analytics", href: "/reports", icon: ChartColumn },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Sites", href: "/sites", icon: Building2 },
      { label: "Issues & Resolution", href: "/issues", icon: CircleAlert },
      { label: "Safety & Quality", href: "/safety-quality", icon: ShieldCheck },
      { label: "Documents", href: "/documents", icon: FileText },
    ],
  },
  {
    title: "Stock & Finance",
    items: [
      { label: "Stock Inventory", href: "/stock-inventory", icon: Boxes },
      { label: "Payment Approvals", href: "/payment-approvals", icon: Receipt },
    ],
  },
  {
    title: "People",
    items: [
      { label: "Contracts & Contractors", href: "/contractors", icon: Handshake },
      { label: "Workforce", href: "/workforce", icon: HardHat },
      { label: "Gate Pass", href: "/gate-pass", icon: DoorOpen },
      { label: "Gatekeeper", href: "/gatekeeper", icon: ScanEye },
    ],
  },
  {
    title: "Admin",
    items: [
      {
        label: "Masters",
        href: "/masters",
        icon: Database,
        children: [
          { label: "In-house Team", href: "/masters/team", icon: Users },
          { label: "Materials", href: "/masters/materials", icon: Package },
          { label: "Modules & Fields", href: "/masters/modules", icon: Boxes },
          { label: "Login Roles", href: "/masters/access-roles", icon: BadgeCheck },
          { label: "Permissions", href: "/masters/permissions", icon: ShieldCheck },
          { label: "Users", href: "/masters/users", icon: Users },
          { label: "Audit Log", href: "/masters/audit", icon: ClipboardList },
          { label: "Contractors", href: "/masters/contractors", icon: Handshake },
          { label: "Team Roles", href: "/masters/roles", icon: BadgeCheck },
          { label: "Contractor Trades", href: "/masters/trades", icon: Wrench },
          { label: "Block / Work Types", href: "/masters/block-types", icon: Boxes },
          { label: "Worker Skills", href: "/masters/skills", icon: HardHat },
          { label: "Stage Templates", href: "/masters/stage-templates", icon: ListChecks },
          { label: "Checklists", href: "/masters/checklist-templates", icon: ClipboardList },
          { label: "Issue Categories", href: "/masters/issue-categories", icon: Tags },
          { label: "Project Types", href: "/masters/project-types", icon: Building2 },
          { label: "Approval Types", href: "/masters/approval-types", icon: FileCheck },
        ],
      },      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

// Most specific match in the sub-menu (so a child with the parent's href is not active on every sub-page)
export function activeChild<T extends { href: string }>(pathname: string, children: T[] = []) {
  return children.filter((c) => isActivePath(pathname, c.href)).sort((a, b) => b.href.length - a.href.length)[0];
}

export type FlatNavItem = { label: string; href: string; icon: LucideIcon; group: string };

// All pages in one list (for search). Sub-pages of Masters are included too.
export const flatNavigation: FlatNavItem[] = navigation.flatMap((group) =>
  group.items.flatMap((item) =>
    item.children
      ? item.children.map((child) => ({ ...child, group: `${group.title} â€º ${item.label}` }))
      : [{ label: item.label, href: item.href, icon: item.icon, group: group.title }],
  ),
);

// Breadcrumb: "/masters/users" -> ["Admin", "Masters", "Users & Roles"]
export type Crumb = { label: string; href: string };

export function getBreadcrumb(pathname: string): Crumb[] {
  for (const group of navigation) {
    for (const item of group.items) {
      if (!isActivePath(pathname, item.href)) continue;
      const child = activeChild(pathname, item.children);
      const crumbs: Crumb[] = [
        { label: group.title, href: group.items[0].href },
        { label: item.label, href: item.href },
      ];
      if (child) crumbs.push({ label: child.label, href: child.href });
      return crumbs;
    }
  }
  return [{ label: "Home", href: "/" }];
}
