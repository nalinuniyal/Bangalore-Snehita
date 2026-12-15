"use client";
import { useActionState, useState } from "react";
import { signInAction, signUpAction, type AuthState } from "./actions";
import { Button, Field, inputCls } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

export function SupabaseAuthForms({ next }: { next: string }) {
  const [tab, setTab] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState<AuthState, FormData>(signInAction, {});
  const [upState, upAction, upPending] = useActionState<AuthState, FormData>(signUpAction, {});
  const state = tab === "in" ? inState : upState;
  return (
    <div>
      <div role="tablist" className="mb-5 grid grid-cols-2 rounded-xl border border-line bg-surface p-1">
        {(["in", "up"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("focus-ring rounded-lg py-2 text-sm font-medium", tab === t ? "bg-purple-soft text-fg" : "text-muted")}>
            {t === "in" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      <form action={tab === "in" ? inAction : upAction} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        {tab === "up" && (
          <Field label="What should Snehita call you?">
            <input name="name" className={inputCls} placeholder="e.g. Ananya" maxLength={40} autoComplete="nickname" />
          </Field>
        )}
        <Field label="Email">
          <input name="email" type="email" required className={inputCls} placeholder="you@example.com" autoComplete="email" />
        </Field>
        <Field label="Password" hint={tab === "up" ? "At least 8 characters." : undefined}>
          <input name="password" type="password" required minLength={8} className={inputCls} autoComplete={tab === "in" ? "current-password" : "new-password"} />
        </Field>
        {state.error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}
        {state.message && <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">{state.message}</p>}
        <Button type="submit" disabled={inPending || upPending}>
          {inPending || upPending ? "Please wait…" : tab === "in" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </div>
  );
}
