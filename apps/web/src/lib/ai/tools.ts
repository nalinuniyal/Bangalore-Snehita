import "server-only";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import {
  BRAND,
  CATEGORIES,
  NEIGHBOURHOODS,
  istNow,
  searchPlaces,
  whatToOrder,
  type Business,
  type CategorySlug,
  type JourneyComparison,
  type Provenance,
} from "@snehita/shared";
import type { Repository } from "../data";
import { compareJourney } from "../providers/traffic";
import { getWeather } from "../providers/weather";
import { resolveLocation } from "../resolve";

const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];
const NB_SLUGS = NEIGHBOURHOODS.map((n) => n.slug) as [string, ...string[]];
const BEER = ["light", "crisp", "fruity", "hoppy", "bitter", "malty", "strong", "seasonal"] as const;

export const toolSchemas = {
  search_places: z.object({
    query: z.string().max(200).optional(),
    neighbourhood: z.enum(NB_SLUGS).optional(),
    category: z.enum(CATEGORY_SLUGS).optional(),
    veg_only: z.boolean().optional(),
    max_price_level: z.number().int().min(1).max(4).optional(),
    indoor_only: z.boolean().optional(),
    limit: z.number().int().min(1).max(10).optional(),
  }),
  get_place_details: z.object({ slug: z.string().min(2).max(120) }),
  what_to_order: z.object({
    slug: z.string().min(2).max(120),
    diet: z.enum(["veg", "non_veg", "vegan", "no_preference"]).optional(),
    beer_profiles: z.array(z.enum(BEER)).max(4).optional(),
    audience: z.enum(["first_timer", "budget", "group", "date", "light_drinker", "spice_lover", "comfort"]).optional(),
    user_confirmed_21_plus: z.boolean().optional(),
  }),
  compare_journey: z.object({
    origin: z.string().min(2).max(120),
    destination: z.string().min(2).max(120),
    travel_mode: z.enum(["DRIVE", "TWO_WHEELER"]).optional(),
  }),
  get_weather: z.object({ neighbourhood: z.enum(NB_SLUGS).optional() }),
  get_events: z.object({ when: z.enum(["today", "tomorrow", "weekend", "next_7_days"]).optional() }),
} as const;

export type ToolName = keyof typeof toolSchemas;

/** JSON-schema tool definitions sent to the AI provider (kept in sync with the zod schemas above). */
export const CLAUDE_TOOLS: Anthropic.Tool[] = [
  {
    name: "search_places",
    description:
      "Search Bangalore Snehita's curated place database (restaurants, breweries, cafes, parks, attractions, shopping...). Returns only places that exist in the database, with provenance flags. Use for any recommendation. Results flagged is_demo are unverified demo records and must be described as such.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text such as 'dosa', 'quiet cafe', 'biryani', 'beer'." },
        neighbourhood: { type: "string", enum: NB_SLUGS },
        category: { type: "string", enum: CATEGORY_SLUGS },
        veg_only: { type: "boolean" },
        max_price_level: { type: "integer", minimum: 1, maximum: 4, description: "1 = budget, 4 = premium" },
        indoor_only: { type: "boolean", description: "Prefer indoor places (e.g. when raining)." },
        limit: { type: "integer", minimum: 1, maximum: 10 },
      },
    },
  },
  {
    name: "get_place_details",
    description: "Full insider profile for one place by slug: why visit, signature experiences, best time, crowd insights, parking, metro, tips, nearby alternatives, verification status.",
    input_schema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] },
  },
  {
    name: "what_to_order",
    description:
      "Ranks items from the place's stored menu for this user. Never invents dishes. Alcoholic items are only returned when user_confirmed_21_plus is true (Karnataka's legal drinking age is 21); only set it if the user has said they are 21+ or their profile says so.",
    input_schema: {
      type: "object",
      properties: {
        slug: { type: "string" },
        diet: { type: "string", enum: ["veg", "non_veg", "vegan", "no_preference"] },
        beer_profiles: { type: "array", items: { type: "string", enum: [...BEER] } },
        audience: { type: "string", enum: ["first_timer", "budget", "group", "date", "light_drinker", "spice_lover", "comfort"] },
        user_confirmed_21_plus: { type: "boolean" },
      },
      required: ["slug"],
    },
  },
  {
    name: "compare_journey",
    description:
      "Compares leaving now vs in 30 vs in 60 minutes between two Bengaluru locations (neighbourhood names like 'Whitefield' or place slugs). Returns durations, a recommendation, provenance (live / historical prediction / estimated) and confidence. Always relay provenance to the user.",
    input_schema: {
      type: "object",
      properties: {
        origin: { type: "string" },
        destination: { type: "string" },
        travel_mode: { type: "string", enum: ["DRIVE", "TWO_WHEELER"] },
      },
      required: ["origin", "destination"],
    },
  },
  {
    name: "get_weather",
    description: "Current weather for a neighbourhood (or the city centre). May return provenance 'unavailable'.",
    input_schema: { type: "object", properties: { neighbourhood: { type: "string", enum: NB_SLUGS } } },
  },
  {
    name: "get_events",
    description: "Verified events listings. Returns events only from attributed sources; may return none.",
    input_schema: { type: "object", properties: { when: { type: "string", enum: ["today", "tomorrow", "weekend", "next_7_days"] } } },
  },
];

export interface ToolRun {
  result: unknown;
  summary: string;
  provenance: Provenance;
  places?: Business[];
  journey?: JourneyComparison;
}

const brief = (b: Business) => ({
  slug: b.slug,
  name: b.name,
  neighbourhood: b.neighbourhood,
  categories: b.categories,
  price_level: b.priceLevel,
  short_description: b.shortDescription,
  ambience: b.ambience,
  veg_friendly: b.dietary.veg,
  serves_alcohol: b.servesAlcohol,
  is_demo: b.isDemo,
  verification_status: b.status,
});

export async function runTool(repo: Repository, name: string, rawInput: unknown): Promise<ToolRun> {
  const schema = toolSchemas[name as ToolName];
  if (!schema) throw new Error(`Unknown tool ${name}`);
  const parsed = schema.safeParse(rawInput);
  if (!parsed.success) throw new Error(`Invalid input for ${name}: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
  const input = parsed.data as Record<string, unknown>;

  switch (name as ToolName) {
    case "search_places": {
      const i = input as z.infer<typeof toolSchemas.search_places>;
      const all = await repo.listBusinesses();
      let results = searchPlaces(all, {
        text: i.query,
        neighbourhood: i.neighbourhood,
        category: i.category,
        veg: i.veg_only,
        maxPriceLevel: i.max_price_level,
        limit: 20,
      });
      if (i.indoor_only) results = results.filter((r) => !r.business.ambience.some((a) => a === "outdoor" || a === "street"));
      results = results.slice(0, i.limit ?? 6);
      const places = results.map((r) => r.business);
      const anyDemo = places.some((p) => p.isDemo);
      return {
        result: {
          count: places.length,
          places: results.map((r) => ({ ...brief(r.business), matched_menu_items: r.matchedItems.map((m) => m.name) })),
          note: places.length === 0 ? "No matching places in the database. Say so honestly; do not invent places." : anyDemo ? "Some results are unverified demo records - say so." : undefined,
        },
        summary: `Found ${places.length} place${places.length === 1 ? "" : "s"}${i.neighbourhood ? ` in ${i.neighbourhood}` : ""}${i.query ? ` for “${i.query}”` : ""}`,
        provenance: anyDemo ? "demo" : places.length ? "verified" : "unavailable",
        places,
      };
    }
    case "get_place_details": {
      const { slug } = input as { slug: string };
      const b = await repo.getBusiness(slug);
      if (!b) return { result: { error: "Place not found in database." }, summary: `No place “${slug}”`, provenance: "unavailable" };
      return {
        result: {
          ...brief(b),
          address: b.address,
          why_visit: b.whyVisit,
          signature_experiences: b.signatureExperiences,
          best_time_to_visit: b.bestTimeToVisit ?? "unknown",
          crowd_insights: b.crowdInsights ?? "unknown",
          parking: b.parking ?? "unknown",
          metro: b.metro ?? "unknown",
          opening_hours: b.hours.length ? b.hours : "not verified - tell the user to check before going",
          rating: b.rating ?? "no attributed rating available",
          tips: b.tips.map((t) => ({ text: t.text, provenance: t.provenance })),
          nearby_alternatives: b.nearbyAlternatives ?? [],
          last_verified_at: b.lastVerifiedAt,
          sources: b.sources.map((s) => s.label),
        },
        summary: `Read profile: ${b.name}`,
        provenance: b.isDemo ? "demo" : "verified",
        places: [b],
      };
    }
    case "what_to_order": {
      const i = input as z.infer<typeof toolSchemas.what_to_order>;
      const b = await repo.getBusiness(i.slug);
      if (!b) return { result: { error: "Place not found." }, summary: "Place not found", provenance: "unavailable" };
      const picks = whatToOrder(b, {
        diet: i.diet === "non_veg" ? "non_veg" : i.diet,
        beerProfiles: i.beer_profiles,
        audience: i.audience,
        includeAlcohol: i.user_confirmed_21_plus === true,
      });
      const hiddenAlcohol = !i.user_confirmed_21_plus && b.menu.some((m) => m.isAlcoholic);
      return {
        result: {
          place: b.name,
          menu_items_on_record: b.menu.length,
          picks: picks.slice(0, 5).map((p) => ({ name: p.item.name, section: p.item.section, description: p.item.description, reasons: p.reasons, price_inr: p.item.price ?? "not verified", verified: p.item.verified })),
          note: [
            b.menu.length === 0 ? "No menu on record. Say you don't have verified menu data; suggest checking the official menu." : null,
            hiddenAlcohol ? "Alcoholic items exist but were hidden because the user hasn't confirmed they are 21+." : null,
            picks.some((p) => !p.item.verified) ? "Menu items are unverified demo data; availability may differ." : null,
          ].filter(Boolean),
        },
        summary: `Menu picks at ${b.name} (${picks.length})`,
        provenance: b.isDemo ? "demo" : "verified",
        places: [b],
      };
    }
    case "compare_journey": {
      const i = input as z.infer<typeof toolSchemas.compare_journey>;
      const [o, d] = await Promise.all([resolveLocation(repo, i.origin), resolveLocation(repo, i.destination)]);
      if (!o || !d) return { result: { error: `Couldn't find ${!o ? i.origin : i.destination} in Bengaluru.` }, summary: "Unknown location", provenance: "unavailable" };
      const j = await compareJourney(o, d, i.travel_mode ?? "DRIVE");
      return {
        result: {
          from: j.origin.label,
          to: j.destination.label,
          options: j.options.map((x) => ({ when: x.label, minutes: x.durationMins, distance_km: x.distanceKm, traffic: x.trafficLevel, route: x.routeSummary })),
          alternatives: j.alternatives,
          recommendation: j.recommendation,
          provenance: j.provenance,
          confidence: j.confidence,
          provider: j.provider,
          notes: j.notes,
        },
        summary: `${j.origin.label} → ${j.destination.label}: ${j.recommendation.headline} (${j.provenance})`,
        provenance: j.provenance,
        journey: j,
      };
    }
    case "get_weather": {
      const { neighbourhood } = input as { neighbourhood?: string };
      const nb = NEIGHBOURHOODS.find((n) => n.slug === neighbourhood);
      const w = await getWeather(nb ?? BRAND.cityCenter);
      return { result: w, summary: w.tempC !== null ? `Weather: ${w.tempC}°C, ${w.condition}` : "Weather unavailable", provenance: w.provenance };
    }
    case "get_events": {
      return {
        result: {
          events: [],
          note: "No verified events source is connected yet (events discovery ships in Phase 2). Tell the user you don't have verified event listings and do not suggest specific events.",
          ist_now: istNow(),
        },
        summary: "Events: no verified source connected",
        provenance: "unavailable",
      };
    }
  }
}

/** True if the reply names the place, by full name or by its bracketed short name, e.g. "Central Tiffin Room (CTR)". */
export function mentionsPlace(reply: string, name: string) {
  const text = reply.toLowerCase();
  const [base, alias] = name.toLowerCase().split(" (");
  if (text.includes(base)) return true;
  const short = alias?.replace(")", "").trim();
  return Boolean(short && short.length >= 3 && new RegExp(`\\b${short.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text));
}
