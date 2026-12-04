"use client";

import { useSyncExternalStore } from "react";
import { useSettings } from "@/lib/settings";

const noop = () => () => {};

// Time browser mein calculate hota hai (server par nahi), taaki greeting aur date hamesha sahi rahein.
function useNow<T>(read: () => T, fallback: T) {
  return useSyncExternalStore(noop, read, () => fallback);
}

function greetingText() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function todayText() {
  return new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function Greeting() {
  const greeting = useNow(greetingText, "Welcome back");
  const today = useNow(todayText, "");
  const [s] = useSettings();
  const firstName = s.userName.split(" ")[0];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">
        {greeting}, {firstName} 👋
      </h1>
      <p className="mt-1 h-5 text-sm text-muted">{today && `${today} · Here's what's happening across your sites.`}</p>
    </div>
  );
}
