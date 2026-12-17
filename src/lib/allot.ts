export const allotRoles = [
  ["all", "All roles"], ["pm", "Project Manager"], ["apm", "Assistant PM"], ["senior", "Senior Engineer"], ["junior", "Junior Engineer"], ["safety", "Safety Engineer"],
  ["quality", "Quality Engineer"], ["supervisor", "Supervisor"], ["contractor", "Contractor"], ["gatekeeper", "Gatekeeper"],
] as const;

// Adds a new document, or a new revision when "id" is given. Returns an error text or "".
export async function sendDoc(data: Record<string, string>, file: File) {
  if (file.size > 5 * 1024 * 1024) return `${file.name}: file must be under 5 MB.`;
  const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(file); });
  try {
    const res = await fetch("/api/role-docs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, file: url, fileName: file.name }) });
    return res.ok ? "" : ((await res.json()).error as string);
  } catch {
    return "Could not save the document. Try again.";
  }
}
