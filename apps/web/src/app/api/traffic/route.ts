import { NextResponse } from "next/server";
import { trafficRequestSchema } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { resolveLocation } from "@/lib/resolve";
import { compareJourney } from "@/lib/providers/traffic";
import { clientKey, rateLimit, tooMany } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rl = rateLimit(clientKey(req, "traffic"), 15, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = trafficRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const repo = await getRepository();
  const [o, d] = await Promise.all([resolveLocation(repo, parsed.data.origin), resolveLocation(repo, parsed.data.destination)]);
  if (!o || !d) return NextResponse.json({ error: "We couldn't find one of those places in Bengaluru." }, { status: 422 });
  if (o.lat === d.lat && o.lng === d.lng) return NextResponse.json({ error: "Start and destination are the same." }, { status: 422 });
  return NextResponse.json(await compareJourney(o, d, parsed.data.travelMode));
}
