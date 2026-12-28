import { NextResponse, type NextRequest } from "next/server";

// Quick check only: the real check is in the (admin) layout and in the backend.
export async function proxy(request: NextRequest) {
  const token = request.cookies.get("bp_superadmin")?.value;
  if (!token) return NextResponse.redirect(new URL("/login", request.url));
  // Admin pages are for the Super Admin only, also on in-app navigation
  const path = request.nextUrl.pathname;
  if (path === "/my" || path.startsWith("/my/") || path === "/files" || path.startsWith("/uploads/")) return NextResponse.next();
  const me = await fetch(`${process.env.STRAPI_URL ?? "http://localhost:1337"}/api/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  // no answer (backend down, old token): the layout handles it
  if (me && me.role !== "superadmin") return NextResponse.redirect(new URL("/my", request.url));
  return NextResponse.next();
}

// /api stays open: the other dashboards still read documents from here (no login there yet)
export const config = { matcher: ["/((?!login|api|_next|favicon.ico).*)"] };
