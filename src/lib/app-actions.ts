"use server";

// Company details and notifications from the backend
import { notifyCategories, type Notification, type NotifyCategory } from "@/data/notifications";
import { send } from "@/lib/strapi";

export type Company = { companyName: string; shortName: string };

// null = nothing saved in the backend yet, or it cannot be read
export async function getCompany(): Promise<Company | null> {
  try {
    const d = (await send("GET", "/company-setting")).data;
    return d?.companyName ? { companyName: d.companyName, shortName: d.shortName || d.companyName } : null;
  } catch {
    return null;
  }
}

export async function saveCompany(company: Company): Promise<string> {
  try {
    await send("PUT", "/company-setting", { data: company });
    return "";
  } catch (e) {
    return e instanceof Error ? e.message : "Could not save.";
  }
}

export async function getNotifications(): Promise<Notification[]> {
  try {
    const rows = (await send("GET", "/notifications?sort=createdAt:desc&pagination[pageSize]=30")).data;
    return rows.map((n: { id: number; title: string; detail: string | null; level: Notification["type"] | null; category: NotifyCategory | null; isRead: boolean | null; createdAt: string }) => ({
      id: n.id, title: n.title, detail: n.detail ?? "", type: n.level ?? "info", unread: !n.isRead, // Quality / Safety put "<block>|<issue>" there: those are issues
      category: n.category && n.category in notifyCategories ? n.category : "issues",
      time: new Date(n.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    }));
  } catch {
    return [];
  }
}
