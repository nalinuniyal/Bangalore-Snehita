"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";
import { env } from "@/lib/env";

const creds = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
  name: z.string().max(40).optional(),
  next: z.string().optional(),
});

export type AuthState = { error?: string; message?: string };

const safeNext = (n?: string) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/home");

export async function signInAction(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = creds.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await getSupabaseServer();
  if (!supabase) return { error: "Supabase isn't configured." };
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { error: error.message === "Invalid login credentials" ? "That email and password don't match." : error.message };
  redirect(safeNext(parsed.data.next));
}

export async function signUpAction(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = creds.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await getSupabaseServer();
  if (!supabase) return { error: "Supabase isn't configured." };
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { display_name: parsed.data.name || undefined }, emailRedirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(safeNext(parsed.data.next))}` },
  });
  if (error) return { error: error.message };
  if (!data.session) return { message: "Almost there! Check your inbox to confirm your email." };
  redirect(safeNext(parsed.data.next));
}
