import type { Business, CategorySlug, MenuItem, PlaceQuery, PlaceResult } from "./types";
import { haversineKm } from "./geo";
import { isOpenAt } from "./time";
import { NEIGHBOURHOODS } from "./constants";

/** Words that map to categories or ambience, so "quiet cafe" or "beer" just work. */
const SYNONYMS: Record<string, { categories?: CategorySlug[]; ambience?: string[]; terms?: string[] }> = {
  beer: { categories: ["breweries"] },
  brewery: { categories: ["breweries"] },
  pub: { categories: ["breweries", "nightlife"] },
  bar: { categories: ["nightlife", "breweries"] },
  drinks: { categories: ["breweries", "nightlife"] },
  coffee: { categories: ["cafes"], terms: ["coffee"] },
  cafe: { categories: ["cafes"] },
  breakfast: { terms: ["breakfast", "tiffin", "dosa", "idli"] },
  tiffin: { terms: ["tiffin"] },
  park: { categories: ["parks"] },
  lake: { categories: ["parks"], ambience: ["lake"] },
  walk: { categories: ["parks"] },
  run: { categories: ["fitness", "parks"] },
  gym: { categories: ["fitness"] },
  shopping: { categories: ["shopping"] },
  shop: { categories: ["shopping"] },
  books: { terms: ["book"] },
  date: { categories: ["date-spots"] },
  romantic: { categories: ["date-spots"] },
  work: { categories: ["work-cafes"] },
  laptop: { categories: ["work-cafes"] },
  quiet: { ambience: ["quiet", "peaceful", "relaxed", "cosy"] },
  peaceful: { ambience: ["quiet", "peaceful", "relaxed"] },
  calm: { ambience: ["quiet", "peaceful", "relaxed"] },
  relaxed: { ambience: ["relaxed", "quiet", "cosy"] },
  lively: { ambience: ["lively", "busy"] },
  indoor: { ambience: ["indoor", "mall"] },
  rain: { ambience: ["indoor", "mall"] },
  raining: { ambience: ["indoor", "mall"] },
  heritage: { ambience: ["heritage"] },
  "late-night": { ambience: ["late-night"] },
  late: { ambience: ["late-night"] },
  "street food": { categories: ["street-food"] },
  street: { categories: ["street-food"] },
  sightseeing: { categories: ["attractions"] },
  tourist: { categories: ["attractions"] },
  karnataka: { terms: ["karnataka"] },
  andhra: { terms: ["andhra"] },
  spicy: { terms: ["spicy"] },
  dessert: { terms: ["dessert", "chocolate", "cake", "ice cream"] },
  jazz: { ambience: ["live jazz"] },
  music: { ambience: ["live jazz"] },
  hidden: { categories: ["hidden-gems"] },
  gem: { categories: ["hidden-gems"] },
};

const STOP = new Set(["the", "a", "an", "in", "near", "at", "best", "good", "find", "me", "for", "to", "with", "and", "of", "place", "places", "where", "can", "i", "get", "some", "bangalore", "bengaluru", "under", "around", "spot", "spots", "show"]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[₹,.!?]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t) && !/^\d+$/.test(t));
}

function haystack(b: Business): string {
  return [
    b.name,
    b.shortDescription,
    b.cuisines.join(" "),
    b.categories.join(" "),
    b.ambience.join(" "),
    b.signatureExperiences.join(" "),
    b.neighbourhood,
    b.menu.map((m) => `${m.name} ${m.section} ${m.tasteTags.join(" ")}`).join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

function matchMenu(b: Business, tokens: string[]): MenuItem[] {
  if (!tokens.length) return [];
  return b.menu.filter((m) => {
    const h = `${m.name} ${m.section} ${m.tasteTags.join(" ")}`.toLowerCase();
    return tokens.some((t) => t.length > 2 && h.includes(t.replace(/s$/, "")));
  });
}

export function searchPlaces(all: Business[], q: PlaceQuery, now: Date = new Date()): PlaceResult[] {
  const tokens = q.text ? tokenize(q.text) : [];
  const synCats = new Set<CategorySlug>();
  const synAmb = new Set<string>();
  const synTerms: string[] = [];
  const lowered = (q.text ?? "").toLowerCase();
  for (const [k, v] of Object.entries(SYNONYMS)) {
    if (lowered.includes(k)) {
      v.categories?.forEach((c) => synCats.add(c));
      v.ambience?.forEach((a) => synAmb.add(a));
      v.terms?.forEach((t) => synTerms.push(t));
    }
  }
  // Mentioned neighbourhood in free text
  let nbFromText: string | undefined;
  for (const nb of NEIGHBOURHOODS) {
    if (lowered.includes(nb.name.toLowerCase()) || lowered.includes(nb.slug.replace(/-/g, " "))) nbFromText = nb.slug;
  }
  if (/\bhsr\b/.test(lowered)) nbFromText = "hsr-layout";
  if (/\bmg road\b/.test(lowered)) nbFromText = "mg-road";
  const neighbourhood = q.neighbourhood ?? nbFromText;
  const nbTokens = new Set(
    neighbourhood ? tokenize(NEIGHBOURHOODS.find((n) => n.slug === neighbourhood)?.name ?? "") : [],
  );
  const textTokens = tokens.filter((t) => !nbTokens.has(t) && !(t === "hsr" || t === "layout"));

  const results: PlaceResult[] = [];
  for (const b of all) {
    if (q.category && !b.categories.includes(q.category)) continue;
    if (neighbourhood && b.neighbourhood !== neighbourhood && !q.near) continue;
    if (q.maxPriceLevel && b.priceLevel > q.maxPriceLevel) continue;
    if (q.maxCostForTwo && b.approxCostForTwo && b.approxCostForTwo > q.maxCostForTwo) continue;
    if (q.veg && !b.dietary.veg) continue;
    if (q.ambience && !b.ambience.some((a) => a.includes(q.ambience!))) continue;
    const openNow = isOpenAt(b.hours, now);
    if (q.openNow && openNow === false) continue;

    let distanceKm: number | undefined;
    if (q.near) {
      distanceKm = haversineKm(q.near, b);
      if (q.radiusKm && distanceKm > q.radiusKm) continue;
    }

    const h = haystack(b);
    let score = 0;
    let textHits = 0;
    for (const t of textTokens) {
      const stem = t.replace(/s$/, "");
      if (b.name.toLowerCase().includes(stem)) {
        score += 6;
        textHits++;
      } else if (h.includes(stem)) {
        score += 3;
        textHits++;
      }
    }
    for (const t of synTerms) if (h.includes(t)) (score += 2), textHits++;
    let synHit = false;
    for (const c of synCats) if (b.categories.includes(c)) (score += 4), (synHit = true);
    for (const a of synAmb) if (b.ambience.some((x) => x.includes(a))) (score += 3), (synHit = true);

    const anyTextIntent = textTokens.length > 0;
    if (anyTextIntent && textHits === 0 && !synHit) continue;

    const matchedItems = matchMenu(b, [...textTokens, ...synTerms]);
    score += matchedItems.length * 2 + matchedItems.filter((m) => m.isSignature).length * 2;
    if (neighbourhood && b.neighbourhood === neighbourhood) score += 2;
    if (distanceKm !== undefined) score += Math.max(0, 5 - distanceKm);
    if (openNow === true) score += 1;
    if (b.status === "published" || b.status === "verified") score += 1;

    results.push({ business: b, score, distanceKm, openNow, matchedItems });
  }

  const sort = q.sort ?? (q.near ? "distance" : "relevance");
  results.sort((a, b) => {
    if (sort === "distance" && a.distanceKm !== undefined && b.distanceKm !== undefined) return a.distanceKm - b.distanceKm;
    if (sort === "price") return a.business.priceLevel - b.business.priceLevel;
    return b.score - a.score || a.business.name.localeCompare(b.business.name);
  });
  return results.slice(0, q.limit ?? 50);
}
