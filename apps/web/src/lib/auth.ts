import "server-only";
import { cookies } from "next/headers";
import { env, isSupabaseConfigured } from "./env";
import { getSupabaseServer } from "./supabase/server";

export const DEMO_COOKIE = "snehita_demo_user";

export type Role = "user" | "contributor" | "moderator" | "editor" | "admin";

export interface SessionUser {
  id: string;
  email?: string;
  displayName: string;
  role: Role;
  mode: "supabase" | "demo";
}

const ROLE_RANK: Record<Role, number> = { user: 0, contributor: 1, moderator: 2, editor: 3, admin: 4 };

export async function getSessionUser(): Promise<SessionUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServer();
    if (!supabase) return null;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const [{ data: profile }, { data: admin }] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", data.user.id).maybeSingle(),
      supabase.from("admin_users").select("role").eq("user_id", data.user.id).maybeSingle(),
    ]);
    return {
      id: data.user.id,
      email: data.user.email,
      displayName: profile?.display_name ?? data.user.email?.split("@")[0] ?? "Friend",
      role: (admin?.role as Role) ?? "user",
      mode: "supabase",
    };
  }
  // Demo mode: a cookie-based pseudo session so every screen is explorable
  // without credentials. Never used when Supabase is configured.
  const c = (await cookies()).get(DEMO_COOKIE)?.value;
  if (!c) return null;
  const name = decodeURIComponent(c).slice(0, 40) || "Friend";
  return { id: "demo-user", displayName: name, role: env.allowDemoAdmin ? "admin" : "user", mode: "demo" };
}

export function hasRole(user: SessionUser | null, min: Role) {
  return !!user && ROLE_RANK[user.role] >= ROLE_RANK[min];
}
