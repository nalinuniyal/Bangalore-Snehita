import type { JourneyComparison, JourneyOption, LatLng, TrafficLevel } from "./types";
import { haversineKm } from "./geo";
import { istNow } from "./time";

export const DEPARTURE_OFFSETS: { key: JourneyOption["key"]; label: string; mins: number }[] = [
  { key: "now", label: "Leave now", mins: 0 },
  { key: "plus30", label: "Leave in 30 min", mins: 30 },
  { key: "plus60", label: "Leave in 60 min", mins: 60 },
];

export function trafficLevelFromRatio(ratio: number | null): TrafficLevel {
  if (ratio === null || !isFinite(ratio)) return "unknown";
  if (ratio < 1.15) return "light";
  if (ratio < 1.4) return "moderate";
  if (ratio < 1.8) return "heavy";
  return "severe";
}

/**
 * Heuristic speed profile for Bengaluru by IST hour. This is NOT live data and
 * NOT a predictive model - it only encodes the widely-known weekday peak
 * pattern so the UI can offer a rough, clearly-labelled estimate when no
 * traffic provider is configured.
 */
export function heuristicSpeedKmh(at: Date): number {
  const { day, hour } = istNow(at);
  const weekday = day >= 1 && day <= 5;
  if (hour >= 23 || hour < 6) return 32;
  if (weekday && ((hour >= 8 && hour < 11) || (hour >= 17 && hour < 21))) return 14;
  if (!weekday && hour >= 17 && hour < 22) return 18;
  return 21;
}

const ROAD_FACTOR = 1.35; // straight-line to road distance, rough

export function estimateJourney(
  origin: { label: string } & LatLng,
  destination: { label: string } & LatLng,
  now: Date = new Date(),
): JourneyComparison {
  const straight = haversineKm(origin, destination);
  const roadKm = Math.round(straight * ROAD_FACTOR * 10) / 10;
  const freeFlow = (roadKm / 32) * 60;
  const options: JourneyOption[] = DEPARTURE_OFFSETS.map((o) => {
    const dep = new Date(now.getTime() + o.mins * 60_000);
    const mins = Math.max(5, Math.round((roadKm / heuristicSpeedKmh(dep)) * 60));
    return {
      key: o.key,
      label: o.label,
      departureTime: dep.toISOString(),
      durationMins: mins,
      baseDurationMins: Math.round(freeFlow),
      distanceKm: roadKm,
      trafficLevel: trafficLevelFromRatio(mins / Math.max(1, freeFlow)),
    };
  });
  return {
    origin,
    destination,
    travelMode: "DRIVE",
    options,
    alternatives: [],
    recommendation: recommendDeparture(options),
    provenance: "estimated",
    confidence: "low",
    provider: "Snehita heuristic (no live traffic)",
    fetchedAt: now.toISOString(),
    notes: [
      "Live traffic is unavailable: no traffic provider is configured.",
      "Times are rough estimates from distance and typical Bengaluru peak hours, not live conditions.",
    ],
  };
}

export function recommendDeparture(options: JourneyOption[]): JourneyComparison["recommendation"] {
  const valid = options.filter((o) => o.durationMins !== null);
  if (!valid.length) return { key: null, headline: "Travel time unavailable", detail: "We couldn't get a travel time right now." };
  const now = valid.find((o) => o.key === "now") ?? valid[0];
  // Compare arrival times, not just durations: waiting 30 min to save 10 is a loss.
  const arrival = (o: JourneyOption) => new Date(o.departureTime).getTime() + (o.durationMins ?? 0) * 60_000;
  // Waiting is only worth it when the road-time saving is meaningful relative to the wait:
  // at least 8 min, and at least a quarter of the time spent waiting.
  const waitMins = (o: JourneyOption) => Math.round((new Date(o.departureTime).getTime() - new Date(now.departureTime).getTime()) / 60_000);
  const worthIt = valid.filter((o) => {
    const s = (now.durationMins ?? 0) - (o.durationMins ?? 0);
    return o.key !== now.key && s >= Math.max(8, waitMins(o) * 0.25);
  });
  const best = worthIt.length ? worthIt.reduce((a, b) => (b.durationMins! < a.durationMins! ? b : a)) : now;
  const bestOverall = valid.reduce((a, b) => (b.durationMins! < a.durationMins! ? b : a));
  const saved = (now.durationMins ?? 0) - (bestOverall.durationMins ?? 0);
  if (best.key === now.key) {
    return {
      key: "now",
      headline: "Leave now",
      detail:
        saved > 0
          ? `Waiting saves only about ${saved} min on the road, so you'd arrive later. Head out now.`
          : "Conditions aren't expected to improve soon. Leaving now gets you there earliest.",
    };
  }
  const arriveDiff = Math.round((arrival(best) - arrival(now)) / 60_000);
  const bestSaved = (now.durationMins ?? 0) - (best.durationMins ?? 0);
  return {
    key: best.key,
    headline: best.label,
    detail: `About ${bestSaved} min less on the road (you'd arrive ${arriveDiff > 0 ? `${arriveDiff} min later` : "at about the same time"}). Worth it if you can wait comfortably.`,
  };
}
