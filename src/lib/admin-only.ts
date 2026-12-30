// The /api routes answer only to a signed-in user. Writing needs the Super Admin.
import { cookies } from "next/headers";
import { STRAPI_URL, TOKEN_COOKIE } from "@/lib/strapi";

// The other dashboards send their login token; the Super Admin's own pages send the cookie
export async function roleOfCaller(req?: Request): Promise<string | null> {
  const token = req?.headers.get("authorization")?.replace(/^Bearer /, "") || (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  return fetch(`${STRAPI_URL}/api/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((me) => me?.role ?? null)
    .catch(() => null);
}

export const signIn = () => Response.json({ error: "Please sign in." }, { status: 401 });

// null = allowed, otherwise the answer to send
export async function refuseOthers(): Promise<Response | null> {
  return (await roleOfCaller()) === "superadmin" ? null : Response.json({ error: "Please sign in as Super Admin." }, { status: 401 });
}

// the name a role has on an allotted document
export const DOC_ROLE: Record<string, string> = {
  "project-manager": "pm", "assistant-pm": "apm", "senior-engineer": "senior", "junior-engineer": "junior",
  "quality-engineer": "quality", "safety-engineer": "safety", supervisor: "supervisor", contractor: "contractor", gatekeeper: "gatekeeper",
};
