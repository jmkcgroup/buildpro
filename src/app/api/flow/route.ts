// Shared flow of all dashboards. The data and the rules live in the backend;
// this only adds the login token of this dashboard.
import { cookies } from "next/headers";
import { STRAPI_URL, TOKEN_COOKIE } from "@/lib/flow-token";

const EMPTY = { issues: [], daily: [], backdates: [], reviews: {} };

async function pass(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return Response.json({ ...EMPTY, error: "Please sign in again." }, { status: 401 });
  try {
    const res = await fetch(`${STRAPI_URL}/api/flow${path}`, { ...init, cache: "no-store", headers: { ...init.headers, Authorization: `Bearer ${token}` } });
    const type = res.headers.get("content-type") ?? "";
    if (res.ok || !type.includes("json")) return new Response(res.body, { status: res.status, headers: { "Content-Type": type } });
    const { error } = await res.json();
    return Response.json({ ...EMPTY, error: error?.message ?? error }, { status: res.status });
  } catch {
    return Response.json({ ...EMPTY, error: "The backend is not running." }, { status: 502 });
  }
}

export async function GET(req: Request) {
  const media = new URL(req.url).searchParams.get("media");
  return pass(media ? `?media=${encodeURIComponent(media)}` : "");
}

export async function POST(req: Request) {
  return pass("", { method: "POST", headers: { "Content-Type": "application/json" }, body: await req.text() });
}
