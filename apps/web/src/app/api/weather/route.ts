import { NextResponse } from "next/server";
import { BRAND, neighbourhoodBySlug } from "@snehita/shared";
import { getWeather } from "@/lib/providers/weather";

export async function GET(req: Request) {
  const nb = neighbourhoodBySlug(new URL(req.url).searchParams.get("nb"));
  const w = await getWeather(nb ?? BRAND.cityCenter);
  return NextResponse.json(w, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
