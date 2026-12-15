import { NextResponse } from "next/server";
import { searchPlaces, type CategorySlug } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { clientKey, rateLimit, tooMany } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const rl = rateLimit(clientKey(req, "places"), 120, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const p = new URL(req.url).searchParams;
  const num = (k: string) => (p.get(k) ? Number(p.get(k)) : undefined);
  const lat = num("lat");
  const lng = num("lng");
  const repo = await getRepository();
  const results = searchPlaces(await repo.listBusinesses(), {
    text: p.get("q")?.slice(0, 200) || undefined,
    neighbourhood: p.get("nb") || undefined,
    category: (p.get("category") as CategorySlug) || undefined,
    veg: p.get("veg") === "1" || undefined,
    maxPriceLevel: num("maxPrice"),
    openNow: p.get("openNow") === "1" || undefined,
    near: lat !== undefined && lng !== undefined && isFinite(lat) && isFinite(lng) ? { lat, lng } : undefined,
    radiusKm: num("radius"),
    sort: (p.get("sort") as "relevance" | "distance" | "price") || undefined,
    limit: Math.min(50, num("limit") ?? 30),
  });
  return NextResponse.json({
    count: results.length,
    results: results.map((r) => ({
      slug: r.business.slug,
      name: r.business.name,
      neighbourhood: r.business.neighbourhood,
      categories: r.business.categories,
      priceLevel: r.business.priceLevel,
      shortDescription: r.business.shortDescription,
      isDemo: r.business.isDemo,
      status: r.business.status,
      lat: r.business.lat,
      lng: r.business.lng,
      accent: r.business.accent,
      distanceKm: r.distanceKm,
      openNow: r.openNow,
      matchedItems: r.matchedItems.map((m) => m.name),
    })),
  });
}
