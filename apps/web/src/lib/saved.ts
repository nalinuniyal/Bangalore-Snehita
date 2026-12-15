"use client";
import { getSupabaseBrowser } from "./supabase/browser";

/**
 * Saved places. Uses Supabase (RLS: owner-only) when signed in; otherwise
 * device-local storage so guests can still build a list.
 */
const KEY = "snehita-saved";

export interface SavedRef {
  slug: string;
  name: string;
  id: string;
  savedAt: string;
}

function readLocal(): SavedRef[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export async function listSaved(): Promise<{ items: SavedRef[]; synced: boolean }> {
  const sb = getSupabaseBrowser();
  if (sb) {
    const { data: u } = await sb.auth.getUser();
    if (u.user) {
      const { data } = await sb.from("saved_places").select("created_at, business:businesses(id, slug, name)").order("created_at", { ascending: false });
      return {
        synced: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items: (data ?? []).map((r: any) => ({ id: r.business.id, slug: r.business.slug, name: r.business.name, savedAt: r.created_at })),
      };
    }
  }
  return { items: readLocal(), synced: false };
}

export async function toggleSaved(ref: Omit<SavedRef, "savedAt">): Promise<boolean> {
  const sb = getSupabaseBrowser();
  if (sb) {
    const { data: u } = await sb.auth.getUser();
    if (u.user) {
      const { data: existing } = await sb.from("saved_places").select("business_id").eq("business_id", ref.id).maybeSingle();
      if (existing) {
        await sb.from("saved_places").delete().eq("business_id", ref.id);
        return false;
      }
      const { error } = await sb.from("saved_places").insert({ user_id: u.user.id, business_id: ref.id });
      if (error) throw error;
      return true;
    }
  }
  const items = readLocal();
  const has = items.some((i) => i.slug === ref.slug);
  const next = has ? items.filter((i) => i.slug !== ref.slug) : [{ ...ref, savedAt: new Date().toISOString() }, ...items];
  localStorage.setItem(KEY, JSON.stringify(next));
  return !has;
}

export function isSavedLocally(slug: string) {
  return readLocal().some((i) => i.slug === slug);
}
