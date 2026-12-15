import { NextResponse } from "next/server";
import { DEMO_COOKIE } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await getSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.delete(DEMO_COOKIE);
  return res;
}
