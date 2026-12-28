"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { send } from "@/lib/strapi";

// Runs the write, then comes back to the same filters; a failure is shown on the page
async function run(form: FormData, fn: (get: (k: string) => string) => Promise<unknown>) {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const query = new URLSearchParams({ project: get("project"), day: get("view") });
  try {
    await fn(get);
  } catch (e) {
    query.set("error", e instanceof Error ? e.message : "Could not save.");
  }
  revalidatePath("/gatekeeper");
  redirect(`/gatekeeper?${query}`);
}

export async function addVisitor(form: FormData) {
  await run(form, (get) => send("POST", "/expected-visitors", { data: {
    project: get("project"), name: get("name"), company: get("company"), mobile: get("mobile"), meet: get("meet"),
    purpose: get("purpose"), day: get("day"), time: get("time") ? `${get("time")}:00.000` : null, state: "waiting",
  } }));
}

export async function setVisitorState(form: FormData) {
  await run(form, (get) => send("PUT", `/expected-visitors/${encodeURIComponent(get("id"))}`, { data: { state: get("state") } }));
}

export async function addBlocked(form: FormData) {
  await run(form, (get) => {
    if (!get("name") && !get("mobile") && !get("vehicleNo")) throw new Error("Enter a name, mobile or vehicle number.");
    return send("POST", "/blocked-people", { data: {
      project: get("project"), name: get("name"), mobile: get("mobile"), vehicleNo: get("vehicleNo"),
      reason: get("reason"), at: new Date().toISOString(),
    } });
  });
}

export async function removeBlocked(form: FormData) {
  await run(form, (get) => send("DELETE", `/blocked-people/${encodeURIComponent(get("id"))}`));
}
