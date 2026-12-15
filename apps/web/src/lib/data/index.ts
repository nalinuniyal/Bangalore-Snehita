import "server-only";
import { isSupabaseConfigured } from "../env";
import { getSupabaseServer } from "../supabase/server";
import { DemoRepository } from "./demo-repository";
import { SupabaseRepository } from "./supabase-repository";
import type { Repository } from "./repository";

export type { Repository } from "./repository";

/** Returns the live repository for this request (Supabase as the current user, or demo). */
export async function getRepository(): Promise<Repository> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseServer();
    if (client) return new SupabaseRepository(client);
  }
  return new DemoRepository();
}
