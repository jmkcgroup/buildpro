"use client";

import { useActionState } from "react";
import { appConfig } from "@/lib/config";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { login } from "./actions";

const input = "mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, "");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <h1 className="text-lg font-semibold">{appConfig.companyName}</h1>
        <p className="mt-1 text-sm text-muted">Sign in to your dashboard</p>
        <form action={action} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">
            Email
            <input name="identifier" autoComplete="username" required className={input} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input name="password" type="password" autoComplete="current-password" required className={input} />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={pending} className={`${buttonStyles("primary")} w-full justify-center`}>
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </Card>
    </main>
  );
}
