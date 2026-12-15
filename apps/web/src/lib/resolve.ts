import "server-only";
import { BRAND, NEIGHBOURHOODS, isInBengaluruRegion, type LatLng } from "@snehita/shared";
import type { Repository } from "./data";

export type LocationInput = { neighbourhood: string } | { placeSlug: string } | { lat: number; lng: number; label?: string } | string;

/** Turns a neighbourhood slug/name, a place slug or coordinates into a labelled point. */
export async function resolveLocation(repo: Repository, input: LocationInput): Promise<({ label: string } & LatLng) | null> {
  if (typeof input === "string") {
    const s = input.trim().toLowerCase();
    if (!s) return null;
    const nb =
      NEIGHBOURHOODS.find((n) => n.slug === s || n.name.toLowerCase() === s) ??
      NEIGHBOURHOODS.find((n) => s.includes(n.name.toLowerCase()) || n.name.toLowerCase().includes(s)) ??
      (/\bhsr\b/.test(s) ? NEIGHBOURHOODS.find((n) => n.slug === "hsr-layout") : undefined) ??
      (/\bmg road\b/.test(s) ? NEIGHBOURHOODS.find((n) => n.slug === "mg-road") : undefined);
    if (nb) return { label: nb.name, lat: nb.lat, lng: nb.lng };
    const all = await repo.listBusinesses();
    const biz = all.find((b) => b.slug === s) ?? all.find((b) => b.name.toLowerCase().includes(s) || s.includes(b.name.toLowerCase().split(" ")[0]));
    if (biz) return { label: biz.name, lat: biz.lat, lng: biz.lng };
    if (/city cent(er|re)|majestic|downtown/.test(s)) return { label: "City centre", ...BRAND.cityCenter };
    return null;
  }
  if ("neighbourhood" in input) return resolveLocation(repo, input.neighbourhood);
  if ("placeSlug" in input) {
    const b = await repo.getBusiness(input.placeSlug);
    return b ? { label: b.name, lat: b.lat, lng: b.lng } : null;
  }
  if (!isInBengaluruRegion(input)) return null;
  return { label: input.label ?? "Your location", lat: input.lat, lng: input.lng };
}
