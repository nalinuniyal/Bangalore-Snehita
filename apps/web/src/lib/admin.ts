import "server-only";
import { redirect } from "next/navigation";
import { getSessionUser, hasRole, type Role, type SessionUser } from "./auth";
import { env, isSupabaseConfigured } from "./env";

/** Server-side guard for admin pages and actions. RLS enforces the same rules in the database. */
export async function requireStaff(min: Role = "moderator"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (!isSupabaseConfigured() && !env.allowDemoAdmin) redirect("/home");
  if (!hasRole(user, min)) redirect("/home?denied=admin");
  return user;
}
