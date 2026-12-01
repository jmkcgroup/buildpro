import {
  LayoutDashboard, ChartColumn, Building2, Layers, CircleAlert, ShieldCheck,
  Handshake, HardHat, Database, Settings, Users, ListChecks, ClipboardList, Tags,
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

// Sidebar menu. Naya page jodna ho to yahan ek item add karein.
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
      { label: "Projects", href: "/projects", icon: Building2 },
      { label: "Sites & Stages", href: "/sites", icon: Layers },
      { label: "Issues & Resolution", href: "/issues", icon: CircleAlert, badge: 64 },
      { label: "Safety & Quality", href: "/safety-quality", icon: ShieldCheck },
    ],
  },
  {
    title: "People",
    items: [
      { label: "Contracts & Contractors", href: "/contractors", icon: Handshake },
      { label: "Workforce & Gate Pass", href: "/workforce", icon: HardHat },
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
          { label: "Users & Roles", href: "/masters/users", icon: Users },
          { label: "Stage Templates", href: "/masters/stage-templates", icon: ListChecks },
          { label: "Checklist Templates", href: "/masters/checklist-templates", icon: ClipboardList },
          { label: "Issue Categories", href: "/masters/issue-categories", icon: Tags },
        ],
      },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export type FlatNavItem = { label: string; href: string; icon: LucideIcon; group: string };

// Saare pages ek list mein (search ke liye). Masters ke sub-pages bhi shamil.
export const flatNavigation: FlatNavItem[] = navigation.flatMap((group) =>
  group.items.flatMap((item) =>
    item.children
      ? item.children.map((child) => ({ ...child, group: `${group.title} › ${item.label}` }))
      : [{ label: item.label, href: item.href, icon: item.icon, group: group.title }],
  ),
);

// Breadcrumb: "/masters/users" -> ["Admin", "Masters", "Users & Roles"]
export function getBreadcrumb(pathname: string): string[] {
  for (const group of navigation) {
    for (const item of group.items) {
      if (!isActivePath(pathname, item.href)) continue;
      const child = item.children?.find((c) => isActivePath(pathname, c.href));
      return child ? [group.title, item.label, child.label] : [group.title, item.label];
    }
  }
  return ["Home"];
}
