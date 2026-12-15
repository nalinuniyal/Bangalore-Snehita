/**
 * Bangalore Snehita - shared domain types.
 * These are the API contracts shared by the web app, the (Phase 4) Expo app
 * and the Supabase schema. Keep them in sync with supabase/migrations.
 */

/** Where a piece of information came from. Shown to users on every card. */
export type Provenance =
  | "live" // fetched from a live provider just now (e.g. Google Routes)
  | "verified" // checked by an admin against an official source
  | "community" // submitted by users, not yet verified
  | "estimated" // computed heuristic / model estimate
  | "historical" // derived from past snapshots
  | "demo" // seed data for development - must never be presented as fact
  | "unavailable";

export type VerificationStatus =
  | "draft"
  | "review"
  | "verified"
  | "published"
  | "needs_refresh"
  | "expired";

export const VERIFICATION_FLOW: VerificationStatus[] = [
  "draft",
  "review",
  "verified",
  "published",
  "needs_refresh",
  "expired",
];

export type CategorySlug =
  | "restaurants"
  | "breweries"
  | "cafes"
  | "nightlife"
  | "street-food"
  | "shopping"
  | "parks"
  | "attractions"
  | "date-spots"
  | "work-cafes"
  | "fitness"
  | "entertainment"
  | "hidden-gems";

export interface Category {
  slug: CategorySlug;
  name: string;
  emoji: string;
  description: string;
}

export interface Neighbourhood {
  id: string;
  slug: string;
  name: string;
  nameKn?: string;
  lat: number;
  lng: number;
  tagline: string;
  description: string;
  vibes: string[];
  metroStations: string[];
  isDemo: boolean;
}

export interface SourceRef {
  label: string;
  url?: string;
  kind: "official" | "provider" | "community" | "editorial" | "demo";
  retrievedAt?: string;
}

export interface BusinessHours {
  /** 0 = Sunday ... 6 = Saturday */
  day: number;
  open: string; // "HH:MM" 24h, IST
  close: string; // "HH:MM" 24h; may be < open for past-midnight
}

export type BeerProfile =
  | "light"
  | "crisp"
  | "fruity"
  | "hoppy"
  | "bitter"
  | "malty"
  | "strong"
  | "seasonal";

export type Audience =
  | "first_timer"
  | "budget"
  | "group"
  | "date"
  | "light_drinker"
  | "spice_lover"
  | "comfort";

export interface MenuItem {
  id: string;
  name: string;
  section: string; // e.g. "Beer", "Breakfast", "Mains"
  description?: string;
  /** INR. null when the price is not verified. */
  price: number | null;
  isVeg: boolean | null; // null = not applicable (drinks) / unknown
  isVegan?: boolean;
  isAlcoholic?: boolean;
  isSignature: boolean;
  tasteTags: string[];
  beerProfiles?: BeerProfile[];
  goodFor: Audience[];
  verified: boolean;
}

export interface InsiderTip {
  id: string;
  businessId: string;
  kind: "timing" | "parking" | "order" | "seating" | "general" | "access";
  text: string;
  provenance: Provenance;
  upvotes: number;
}

export interface Business {
  id: string;
  slug: string;
  name: string;
  categories: CategorySlug[];
  neighbourhood: string; // neighbourhood slug
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  website?: string;
  /** 1 = budget, 4 = premium. */
  priceLevel: 1 | 2 | 3 | 4;
  /** Approx cost for two in INR - always an estimate unless verified. */
  approxCostForTwo?: number;
  cuisines: string[];
  ambience: string[];
  dietary: { veg: boolean; nonVeg: boolean; veganOptions: boolean };
  servesAlcohol: boolean;
  shortDescription: string;
  whyVisit: string;
  signatureExperiences: string[];
  bestTimeToVisit?: string;
  crowdInsights?: string;
  parking?: string;
  metro?: { station: string; note?: string };
  hours: BusinessHours[];
  hoursVerified: boolean;
  menu: MenuItem[];
  tips: InsiderTip[];
  nearbyAlternatives?: string[]; // business slugs
  /** Rating only if it comes from an attributed source. Never invented. */
  rating?: { value: number; count?: number; source: string; retrievedAt: string };
  status: VerificationStatus;
  lastVerifiedAt: string | null;
  sources: SourceRef[];
  isDemo: boolean;
  accent?: string; // gradient seed for the card art
}

export interface LatLng {
  lat: number;
  lng: number;
}

/* ---------------- Traffic ---------------- */

export type TrafficLevel = "light" | "moderate" | "heavy" | "severe" | "unknown";

export interface JourneyOption {
  key: "now" | "plus30" | "plus60";
  label: string;
  departureTime: string; // ISO
  durationMins: number | null;
  /** Duration without traffic, when the provider gives it. */
  baseDurationMins: number | null;
  distanceKm: number | null;
  trafficLevel: TrafficLevel;
  routeSummary?: string;
  polyline?: string;
}

export interface RouteAlternative {
  summary: string;
  durationMins: number | null;
  distanceKm: number | null;
  polyline?: string;
}

export interface JourneyComparison {
  origin: { label: string } & LatLng;
  destination: { label: string } & LatLng;
  travelMode: "DRIVE" | "TWO_WHEELER";
  options: JourneyOption[];
  alternatives: RouteAlternative[];
  recommendation: {
    key: JourneyOption["key"] | null;
    headline: string;
    detail: string;
  };
  provenance: Provenance;
  confidence: "high" | "medium" | "low";
  provider: string;
  fetchedAt: string;
  notes: string[];
}

/* ---------------- Weather ---------------- */

export interface WeatherSnapshot {
  tempC: number | null;
  feelsLikeC?: number | null;
  condition: string;
  isRaining: boolean;
  precipitationProbability?: number | null;
  icon: "sun" | "cloud" | "rain" | "storm" | "fog" | "moon" | "unknown";
  provenance: Provenance;
  provider: string;
  attribution?: { label: string; url: string };
  fetchedAt: string;
}

/* ---------------- AI ---------------- */

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ToolTrace {
  tool: string;
  input: unknown;
  summary: string;
  provenance: Provenance;
}

export interface ChatContext {
  neighbourhood?: string;
  lat?: number;
  lng?: number;
  budget?: number;
  preferences?: Partial<UserPreferences>;
}

export interface ChatResponse {
  reply: string;
  places: Pick<Business, "slug" | "name" | "neighbourhood" | "categories" | "isDemo">[];
  journey?: JourneyComparison;
  traces: ToolTrace[];
  /** "offline" = rule-based engine; otherwise the AI provider id (xai, gemini, groq, anthropic). */
  engine: "xai" | "gemini" | "groq" | "anthropic" | "offline";
  model?: string;
  notice?: string;
}

/* ---------------- Users ---------------- */

export type DietPreference = "veg" | "non_veg" | "vegan" | "eggetarian" | "no_preference";

export interface UserPreferences {
  diet: DietPreference;
  budget: "budget" | "moderate" | "premium";
  favouriteNeighbourhoods: string[];
  cuisines: string[];
  nightlife: string[];
  music: string[];
  fitness: string[];
  travelModes: ("metro" | "cab" | "auto" | "two_wheeler" | "car" | "walk" | "bus")[];
  languages: string[];
  drinksAlcohol: boolean;
  personalizeWithHistory: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  diet: "no_preference",
  budget: "moderate",
  favouriteNeighbourhoods: [],
  cuisines: [],
  nightlife: [],
  music: [],
  fitness: [],
  travelModes: ["metro", "cab"],
  languages: ["English"],
  drinksAlcohol: false,
  personalizeWithHistory: false,
};

/* ---------------- Search ---------------- */

export interface PlaceQuery {
  text?: string;
  neighbourhood?: string;
  category?: CategorySlug;
  maxPriceLevel?: number;
  maxCostForTwo?: number;
  veg?: boolean;
  openNow?: boolean;
  near?: LatLng;
  radiusKm?: number;
  ambience?: string;
  sort?: "relevance" | "distance" | "price";
  limit?: number;
}

export interface PlaceResult {
  business: Business;
  score: number;
  distanceKm?: number;
  openNow: boolean | null;
  matchedItems: MenuItem[];
}
