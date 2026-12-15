import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { Button, Card, Field, inputCls } from "@/components/ui/primitives";
import { SupabaseAuthForms } from "./auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/home" } = await searchParams;
  if (await getSessionUser()) redirect(next.startsWith("/") ? next : "/home");
  const supabase = isSupabaseConfigured();
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <Card className="p-6 sm:p-7">
          <h1 className="font-display text-2xl font-bold tracking-tight">Welcome, friend</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Sign in to save places, plans and preferences.</p>
          {supabase ? (
            <SupabaseAuthForms next={next} />
          ) : (
            <form action="/api/auth/demo" method="post" className="flex flex-col gap-4">
              <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                Demo mode: Supabase isn&apos;t configured, so this creates a local demo session (no password, nothing stored on a server).{" "}
                <Link href="/setup" className="underline">
                  See setup
                </Link>
                .
              </div>
              <input type="hidden" name="next" value={next} />
              <Field label="What should Snehita call you?">
                <input name="name" className={inputCls} placeholder="e.g. Ananya" maxLength={40} required />
              </Field>
              <Button type="submit">Continue in demo mode</Button>
            </form>
          )}
        </Card>
        <p className="mt-5 text-center text-sm text-subtle">
          <Link href="/home" className="hover:text-fg">
            Skip for now and explore →
          </Link>
        </p>
      </div>
    </main>
  );
}
