"use server";

// The sites of the signed-in user, with the names the backend has
import { getMe } from "@/lib/strapi";

export type SiteRef = { slug: string; name: string; area: string };

export async function myName(): Promise<string> {
  return (await getMe())?.fullName ?? "";
}

export async function mySites(): Promise<SiteRef[]> {
  return (await getMe())?.sites ?? [];
}
