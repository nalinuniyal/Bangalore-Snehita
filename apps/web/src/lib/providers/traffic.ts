import "server-only";
import {
  DEPARTURE_OFFSETS,
  estimateJourney,
  recommendDeparture,
  trafficLevelFromRatio,
  type JourneyComparison,
  type JourneyOption,
  type LatLng,
  type RouteAlternative,
} from "@snehita/shared";
import { env } from "../env";
import { cached, fetchWithTimeout } from "../cache";
import { log } from "../log";
import { getSupabaseAdmin } from "../supabase/server";

type Place = { label: string } & LatLng;

export interface TrafficProvider {
  name: string;
  compare(origin: Place, destination: Place, mode: "DRIVE" | "TWO_WHEELER"): Promise<JourneyComparison>;
}

const ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";
const secs = (d?: string) => (d ? Number(d.replace("s", "")) : null);

interface GRoute {
  duration?: string;
  staticDuration?: string;
  distanceMeters?: number;
  description?: string;
  polyline?: { encodedPolyline?: string };
}

/** Google Routes API (traffic-aware). Server-side only; key never reaches the browser. */
class GoogleRoutesProvider implements TrafficProvider {
  name = "Google Routes API";
  constructor(private key: string) {}

  private async call(body: Record<string, unknown>): Promise<GRoute[]> {
    const res = await fetchWithTimeout(ROUTES_URL, {
      method: "POST",
      timeoutMs: 8000,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": this.key,
        "X-Goog-FieldMask": "routes.duration,routes.staticDuration,routes.distanceMeters,routes.description,routes.polyline.encodedPolyline",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Routes API ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = (await res.json()) as { routes?: GRoute[] };
    return json.routes ?? [];
  }

  async compare(origin: Place, destination: Place, mode: "DRIVE" | "TWO_WHEELER"): Promise<JourneyComparison> {
    const wp = (p: LatLng) => ({ location: { latLng: { latitude: p.lat, longitude: p.lng } } });
    const base = { origin: wp(origin), destination: wp(destination), travelMode: mode, languageCode: "en-IN", regionCode: "IN", units: "METRIC" };
    const now = Date.now();
    // TRAFFIC_AWARE_OPTIMAL gives the best traffic estimate; future departures use Google's
    // historical-average prediction (BEST_GUESS). Alternatives come from a TRAFFIC_AWARE call.
    const timed = DEPARTURE_OFFSETS.map((o) => ({
      ...o,
      departure: new Date(now + Math.max(o.mins, 1) * 60_000),
    }));
    const [optionRoutes, altRoutes] = await Promise.all([
      Promise.all(
        timed.map((o) =>
          this.call({
            ...base,
            routingPreference: "TRAFFIC_AWARE_OPTIMAL",
            ...(o.mins > 0 ? { departureTime: o.departure.toISOString() } : {}),
            ...(mode === "DRIVE" ? { trafficModel: "BEST_GUESS" } : {}),
          }).catch((e) => {
            log("warn", "routes.option_failed", { key: o.key, error: String(e) });
            return [] as GRoute[];
          }),
        ),
      ),
      this.call({ ...base, routingPreference: "TRAFFIC_AWARE", computeAlternativeRoutes: true }).catch(() => [] as GRoute[]),
    ]);

    const options: JourneyOption[] = timed.map((o, i) => {
      const r = optionRoutes[i][0];
      const d = secs(r?.duration);
      const s = secs(r?.staticDuration);
      return {
        key: o.key,
        label: o.label,
        departureTime: (o.mins > 0 ? o.departure : new Date(now)).toISOString(),
        durationMins: d !== null ? Math.round(d / 60) : null,
        baseDurationMins: s !== null ? Math.round(s / 60) : null,
        distanceKm: r?.distanceMeters ? Math.round(r.distanceMeters / 100) / 10 : null,
        trafficLevel: trafficLevelFromRatio(d && s ? d / s : null),
        routeSummary: r?.description,
        polyline: r?.polyline?.encodedPolyline,
      };
    });
    if (options.every((o) => o.durationMins === null)) throw new Error("Routes API returned no routes");

    const mainSummary = options[0].routeSummary;
    const alternatives: RouteAlternative[] = altRoutes
      .filter((r) => r.description !== mainSummary)
      .slice(0, 2)
      .map((r) => ({
        summary: r.description ?? "Alternative route",
        durationMins: secs(r.duration) !== null ? Math.round(secs(r.duration)! / 60) : null,
        distanceKm: r.distanceMeters ? Math.round(r.distanceMeters / 100) / 10 : null,
        polyline: r.polyline?.encodedPolyline,
      }));

    return {
      origin,
      destination,
      travelMode: mode,
      options,
      alternatives,
      recommendation: recommendDeparture(options),
      provenance: "live",
      confidence: "medium",
      provider: this.name,
      fetchedAt: new Date(now).toISOString(),
      notes: [
        "'Leave now' uses current traffic from Google.",
        "'+30' and '+60' are Google's predictions from historical traffic patterns, not guarantees.",
        "Rain, accidents and events can change conditions quickly.",
      ],
    };
  }
}

async function snapshot(j: JourneyComparison) {
  // Store live results for future historical trend analysis (Phase 2). Best-effort.
  const admin = getSupabaseAdmin();
  if (!admin || j.provenance !== "live") return;
  const rows = j.options
    .filter((o) => o.durationMins !== null)
    .map((o) => ({
      origin: `SRID=4326;POINT(${j.origin.lng} ${j.origin.lat})`,
      destination: `SRID=4326;POINT(${j.destination.lng} ${j.destination.lat})`,
      origin_label: j.origin.label,
      destination_label: j.destination.label,
      departure_time: o.departureTime,
      duration_s: o.durationMins! * 60,
      static_duration_s: o.baseDurationMins ? o.baseDurationMins * 60 : null,
      distance_m: o.distanceKm ? Math.round(o.distanceKm * 1000) : null,
      provider: j.provider,
      provenance: o.key === "now" ? "live" : "historical",
    }));
  const { error } = await admin.from("traffic_snapshots").insert(rows);
  if (error) log("warn", "traffic.snapshot_failed", { error: error.message });
}

export async function compareJourney(origin: Place, destination: Place, mode: "DRIVE" | "TWO_WHEELER" = "DRIVE"): Promise<JourneyComparison> {
  const key = `traffic:${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}>${destination.lat.toFixed(3)},${destination.lng.toFixed(3)}:${mode}`;
  if (env.googleMapsServerKey) {
    try {
      // 3-minute cache keeps costs down while staying fresh.
      const result = await cached(key, 3 * 60_000, () => new GoogleRoutesProvider(env.googleMapsServerKey!).compare(origin, destination, mode));
      void snapshot(result);
      return result;
    } catch (e) {
      log("error", "traffic.google_failed", { error: String(e) });
      const fallback = estimateJourney(origin, destination);
      fallback.notes.unshift("Google Routes failed for this request, so this is a fallback estimate.");
      return fallback;
    }
  }
  return estimateJourney(origin, destination);
}
