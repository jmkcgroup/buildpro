"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { STRAPI_URL, TOKEN_COOKIE } from "@/lib/strapi";

export async function login(_prev: string, form: FormData): Promise<string> {
  const identifier = String(form.get("identifier") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!identifier || !password) return "Enter your email and password.";

  let token: string;
  let home = "/dashboard";
  try {
    const res = await fetch(`${STRAPI_URL}/api/auth/local`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
      cache: "no-store",
    });
    if (res.status === 429) return "Too many attempts. Try again after some time.";
    if (!res.ok) return "Wrong email or password.";
    token = (await res.json()).jwt;
    const me = await fetch(`${STRAPI_URL}/api/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!me.ok) return "This account cannot open this dashboard.";
    // Super Admin gets the admin dashboard, roles made from the UI get their own view. Every other role has its own dashboard.
    if ((await me.json()).role !== "superadmin") {
      const config = await fetch(`${STRAPI_URL}/api/dashboard/config`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!config.ok || !(await config.json()).user.custom) return "This account cannot open this dashboard. Please use your own dashboard.";
      home = "/my";
    }
  } catch {
    return "Could not reach the server. Check that the backend is running.";
  }

  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7,
  });
  redirect(home);
}

export async function logout() {
  (await cookies()).delete(TOKEN_COOKIE);
  redirect("/login");
}
