// Files of module records. The login cookie is added here; the backend checks the permission.
import type { NextRequest } from "next/server";
import { backend } from "@/lib/builder";

const part = (req: NextRequest, name: string) => encodeURIComponent(req.nextUrl.searchParams.get(name) ?? "");

export async function GET(req: NextRequest) {
  const exporting = req.nextUrl.searchParams.has("export");
  const query = new URLSearchParams(req.nextUrl.searchParams);
  query.delete("export");
  query.delete("module");
  const res = await backend(
    exporting ? `/dashboard/export/${part(req, "module")}?${query}` : `/dashboard/files/${part(req, "module")}/${part(req, "id")}/${part(req, "field")}`,
  );
  if (!res.ok) return new Response("Not available.", { status: res.status });
  const headers = new Headers({ "X-Content-Type-Options": "nosniff" });
  headers.set("Content-Type", res.headers.get("Content-Type") ?? "application/octet-stream");
  headers.set("Content-Disposition", exporting ? `attachment; filename="${part(req, "module")}.csv"` : (res.headers.get("Content-Disposition") ?? "attachment"));
  return new Response(res.body, { headers });
}

export async function POST(req: NextRequest) {
  const res = await backend(`/dashboard/files/${part(req, "module")}/${part(req, "field")}`, { method: "POST", body: await req.formData() });
  const body = await res.json().catch(() => ({}));
  return Response.json(res.ok ? body : { error: body.error?.message ?? "Could not upload the file." }, { status: res.status });
}
