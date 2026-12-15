import { NextResponse } from "next/server";
import { DEMO_COOKIE } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

/** Demo-mode sign in (only when Supabase is not configured). */
export async function POST(req: Request) {
  if (isSupabaseConfigured()) return NextResponse.json({ error: "Demo sign-in is disabled when Supabase is configured." }, { status: 403 });
  const form = await req.formData();
  const name = String(form.get("name") ?? "Friend").replace(/[^\p{L}\p{N} .'-]/gu, "").slice(0, 40) || "Friend";
  const next = String(form.get("next") ?? "/home");
  const res = NextResponse.redirect(new URL(next.startsWith("/") && !next.startsWith("//") ? next : "/home", req.url), 303);
  res.cookies.set(DEMO_COOKIE, encodeURIComponent(name), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
