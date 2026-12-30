import type { Role } from "./stock-flow";

// App-wide settings. To change the name/logo, edit only this file.
export const appConfig = {
  defaultRole: "superadmin" as Role, // fixed role of this dashboard in the stock workflow
  companyName: "BuildPro Constructions",
  shortName: "BuildPro",
  logoText: "BP",
  reviewRole: "Super Admin", // this role acts in the stage checklist/approval
  dashboardTitle: "Super Admin",
  currentUser: {
    name: "", // filled from the login
    role: "VP - CEO",
    initials: "",
  },
};

// Dashboard switcher (demo). On deploy, put the sub-domain URLs in .env.
export const dashboards = [
  { title: "Super Admin", url: process.env.NEXT_PUBLIC_CEO_URL ?? "http://localhost:3000" },
  { title: "Project Manager", url: process.env.NEXT_PUBLIC_PM_URL ?? "http://localhost:3001" },
  { title: "Stock Inventory", url: process.env.NEXT_PUBLIC_STOCK_URL ?? "http://localhost:3010" },
  { title: "Accountant", url: process.env.NEXT_PUBLIC_ACCOUNTANT_URL ?? "http://localhost:3011" },
  { title: "Gatekeeper", url: process.env.NEXT_PUBLIC_GATE_URL ?? "http://localhost:3006" },
  { title: "Supervisor", url: process.env.NEXT_PUBLIC_SUPERVISOR_URL ?? "http://localhost:3007" },
];