import type { Role } from "./stock-flow";

// App-wide settings. Naam/logo badalna ho to sirf yahi file edit karein.
export const appConfig = {
  defaultRole: "superadmin" as Role, // stock workflow me is dashboard ka fixed role
  companyName: "BuildPro Constructions",
  shortName: "BuildPro",
  logoText: "BP",
  reviewRole: "Super Admin", // stage checklist/approval me ye role act karta hai
  dashboardTitle: "Super Admin",
  currentUser: {
    name: "Rajesh Mehta",
    role: "VP - CEO",
    initials: "RM",
  },
};

// Dashboard switcher (demo). Deploy par sub-domain URLs .env me daalein.
export const dashboards = [
  { title: "Super Admin", url: process.env.NEXT_PUBLIC_CEO_URL ?? "http://localhost:3000" },
  { title: "Project Manager", url: process.env.NEXT_PUBLIC_PM_URL ?? "http://localhost:3001" },
];