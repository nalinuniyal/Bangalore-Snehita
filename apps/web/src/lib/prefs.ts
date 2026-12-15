"use client";
import { DEFAULT_PREFERENCES, type UserPreferences } from "@snehita/shared";
import { getSupabaseBrowser } from "./supabase/browser";

const KEY = "snehita-prefs";

export function readLocalPrefs(): UserPreferences {
  try {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function loadPrefs(): Promise<{ prefs: UserPreferences; synced: boolean }> {
  const sb = getSupabaseBrowser();
  if (sb) {
    const { data: u } = await sb.auth.getUser();
    if (u.user) {
      const { data } = await sb.from("user_preferences").select("*").eq("user_id", u.user.id).maybeSingle();
      if (data) {
        const prefs: UserPreferences = {
          diet: data.diet,
          budget: data.budget,
          favouriteNeighbourhoods: data.favourite_neighbourhoods,
          cuisines: data.cuisines,
          nightlife: data.nightlife,
          music: data.music,
          fitness: data.fitness,
          travelModes: data.travel_modes,
          languages: data.languages,
          drinksAlcohol: data.drinks_alcohol,
          personalizeWithHistory: data.personalize_with_history,
        };
        localStorage.setItem(KEY, JSON.stringify(prefs));
        return { prefs, synced: true };
      }
    }
  }
  return { prefs: readLocalPrefs(), synced: false };
}

export async function savePrefs(p: UserPreferences): Promise<{ synced: boolean }> {
  localStorage.setItem(KEY, JSON.stringify(p));
  const sb = getSupabaseBrowser();
  if (sb) {
    const { data: u } = await sb.auth.getUser();
    if (u.user) {
      const { error } = await sb.from("user_preferences").upsert({
        user_id: u.user.id,
        diet: p.diet,
        budget: p.budget,
        favourite_neighbourhoods: p.favouriteNeighbourhoods,
        cuisines: p.cuisines,
        nightlife: p.nightlife,
        music: p.music,
        fitness: p.fitness,
        travel_modes: p.travelModes,
        languages: p.languages,
        drinks_alcohol: p.drinksAlcohol,
        personalize_with_history: p.personalizeWithHistory,
      });
      if (error) throw error;
      return { synced: true };
    }
  }
  return { synced: false };
}

export async function deleteMyData() {
  for (const k of ["snehita-prefs", "snehita-saved", "snehita-nb"]) localStorage.removeItem(k);
  sessionStorage.removeItem("snehita-chat");
  const sb = getSupabaseBrowser();
  if (sb) {
    const { data: u } = await sb.auth.getUser();
    if (u.user) {
      await sb.from("saved_places").delete().eq("user_id", u.user.id);
      await sb.from("user_preferences").delete().eq("user_id", u.user.id);
    }
  }
}
