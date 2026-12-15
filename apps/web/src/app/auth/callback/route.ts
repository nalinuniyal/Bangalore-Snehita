import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";

/** Email confirmation / OAuth code exchange. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/home";
  if (code) {
    const supabase = await getSupabaseServer();
    await supabase?.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next.startsWith("/") && !next.startsWith("//") ? next : "/home", req.url));
}
