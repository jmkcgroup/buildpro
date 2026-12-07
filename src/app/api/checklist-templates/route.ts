import { promises as fs } from "fs";
import path from "path";

// Super Admin ke checklist templates ek JSON file me save hote hain, taaki baaki dashboards (PM, team) unhe dekh sakein.
// GET: har dashboard padh sakta hai (CORS open). PUT: sirf Super Admin app (same-origin) — CORS header nahi diya, to doosre origin se write nahi hoga.
const FILE = path.join(process.cwd(), "data", "checklist-templates.json");

const readCors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };

export async function GET() {
  try {
    const items = JSON.parse(await fs.readFile(FILE, "utf8"));
    return Response.json({ items }, { headers: readCors });
  } catch {
    // Abhi kuch save nahi hua: client apne defaults use karega
    return Response.json({ items: null }, { headers: readCors });
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: readCors });
}

export async function PUT(request: Request) {
  const { items } = await request.json().catch(() => ({ items: null }));
  if (!Array.isArray(items)) return Response.json({ error: "items must be an array" }, { status: 400 });
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2));
  return Response.json({ ok: true });
}
