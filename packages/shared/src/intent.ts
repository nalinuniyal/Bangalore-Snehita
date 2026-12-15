import type { BeerProfile, CategorySlug } from "./types";
import { NEIGHBOURHOODS, BEER_PROFILES } from "./constants";

export interface ParsedIntent {
  kind: "traffic" | "order" | "places" | "plan" | "events" | "weather" | "general";
  neighbourhood?: string;
  from?: string;
  to?: string;
  budget?: number;
  hours?: number;
  category?: CategorySlug;
  beerProfiles: BeerProfile[];
  veg: boolean;
  raining: boolean;
  placeName?: string;
  text: string;
}

function findNeighbourhood(fragment: string): string | undefined {
  const f = fragment.toLowerCase();
  if (/\bhsr\b/.test(f)) return "hsr-layout";
  if (/\bmg road\b/.test(f)) return "mg-road";
  if (/\be-?city\b|electronic city/.test(f)) return "electronic-city";
  for (const nb of NEIGHBOURHOODS) if (f.includes(nb.name.toLowerCase())) return nb.slug;
  return undefined;
}

/** Lightweight rule-based parser used by the offline engine and for search hints. */
export function parseIntent(text: string): ParsedIntent {
  const t = text.toLowerCase();
  const out: ParsedIntent = { kind: "general", beerProfiles: [], veg: false, raining: false, text };

  const fromTo = t.match(/from\s+([a-z .-]+?)\s+to\s+([a-z .-]+?)(?:[?.,!]|\s+(?:now|today|tonight|at|by|in|after|before)\b|$)/);
  const leaveFor = !fromTo ? t.match(/leave\s+(?:from\s+)?([a-z .-]+?)\s+(?:for|to)\s+([a-z .-]+?)(?:[?.,!]|\s+(?:now|today|tonight|at|by|in|after|before)\b|$)/) : null;
  if (leaveFor && findNeighbourhood(leaveFor[1]) && findNeighbourhood(leaveFor[2])) {
    out.from = findNeighbourhood(leaveFor[1]);
    out.to = findNeighbourhood(leaveFor[2]);
  }
  if (fromTo) {
    out.from = findNeighbourhood(fromTo[1]) ?? fromTo[1].trim();
    out.to = findNeighbourhood(fromTo[2]) ?? fromTo[2].trim();
  }
  if (fromTo || out.from || /traffic|leave now|when should i leave|time to leave|should i leave|avoid.*traffic|commute|route|roads? to avoid/.test(t)) out.kind = "traffic";

  const budget = t.match(/(?:₹|rs\.?|inr|under|budget(?: of| is)?)\s*([0-9][0-9,]{1,6})/);
  if (budget) out.budget = Number(budget[1].replace(/,/g, ""));
  const hrs = t.match(/(\d+(?:\.\d+)?)\s*(?:-|\s)?(?:hours?|hrs?)/);
  if (hrs) out.hours = Number(hrs[1]);

  out.veg = /\b(veg|vegetarian|pure veg)\b/.test(t) && !/non[- ]?veg/.test(t);
  out.raining = /\brain|raining|rainy|monsoon\b/.test(t);
  for (const p of BEER_PROFILES) if (t.includes(p.slug)) out.beerProfiles.push(p.slug);

  if (out.kind === "general") {
    if (/what should i order|what to order|which beer|must[- ]try|best (?:dish|item)|order at|try at/.test(t)) out.kind = "order";
    else if (/plan|itinerary|exploration|hours?\b.*(?:do|explore)|date plan|evening/.test(t)) out.kind = "plan";
    else if (/event|happening|this weekend|concert|gig|comedy|meetup/.test(t)) out.kind = "events";
    else if (/weather|rain(?:ing)? (?:today|now)|temperature/.test(t)) out.kind = "weather";
    else out.kind = "places";
  }

  const at = t.match(/\b(?:at|about|is special about|order at|try at)\s+([a-z0-9' ]+?)(?:\s+(?:in|at|if|for)\b|[?.,!]|$)/);
  if (at) out.placeName = at[1].trim();
  if (!out.from) out.neighbourhood = findNeighbourhood(t);

  // Word boundaries matter: "Malleshwaram" contains "mall", "Indiranagar" contains "bar".
  const catMap: [RegExp, CategorySlug][] = [
    [/\b(?:brew\w*|beers?|pubs?)\b/, "breweries"],
    [/\b(?:cafes?|coffee)\b/, "cafes"],
    [/\b(?:street food|thindi|chaat)\b/, "street-food"],
    [/\b(?:parks?|lakes?|gardens?)\b/, "parks"],
    [/\b(?:shop\w*|markets?|malls?)\b/, "shopping"],
    [/\bdate\b/, "date-spots"],
    [/\b(?:work from|work-friendly|laptop)\b/, "work-cafes"],
    [/\b(?:gym|fitness|run|running)\b/, "fitness"],
    [/\b(?:nightlife|bars?|tonight with friends)\b/, "nightlife"],
    [/\bhidden gems?\b/, "hidden-gems"],
    [/\b(?:tourist|sightseeing|landmarks?|visit in bangalore)\b/, "attractions"],
  ];
  for (const [re, c] of catMap) if (re.test(t)) {
    out.category = c;
    break;
  }
  return out;
}
