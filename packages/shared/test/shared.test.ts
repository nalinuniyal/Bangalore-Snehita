import { describe, expect, it } from "vitest";
import {
  DEMO_BUSINESSES,
  NEIGHBOURHOODS,
  searchPlaces,
  whatToOrder,
  estimateJourney,
  recommendDeparture,
  parseIntent,
  isOpenAt,
  canTransition,
  haversineKm,
  demoBusinessBySlug,
} from "../src/index";

describe("demo data integrity", () => {
  it("every business is labelled demo, unverified and in a known neighbourhood", () => {
    const slugs = new Set(NEIGHBOURHOODS.map((n) => n.slug));
    for (const b of DEMO_BUSINESSES) {
      expect(b.isDemo).toBe(true);
      expect(b.status).not.toBe("published");
      expect(b.rating).toBeUndefined();
      expect(slugs.has(b.neighbourhood), `${b.slug} -> ${b.neighbourhood}`).toBe(true);
      expect(b.menu.every((m) => m.price === null && !m.verified)).toBe(true);
    }
  });
  it("nearby alternatives reference real slugs", () => {
    for (const b of DEMO_BUSINESSES) for (const s of b.nearbyAlternatives ?? []) expect(demoBusinessBySlug(s), s).toBeTruthy();
  });
  it("slugs are unique", () => {
    expect(new Set(DEMO_BUSINESSES.map((b) => b.slug)).size).toBe(DEMO_BUSINESSES.length);
  });
});

describe("search", () => {
  it("finds dosa places", () => {
    const r = searchPlaces(DEMO_BUSINESSES, { text: "best dosa in Bangalore" });
    expect(r.length).toBeGreaterThan(2);
    expect(r[0].matchedItems.some((m) => /dosa/i.test(m.name))).toBe(true);
  });
  it("biryani near HSR falls back to nothing in HSR (no fabricated results)", () => {
    const r = searchPlaces(DEMO_BUSINESSES, { text: "biryani near HSR" });
    expect(r.every((x) => x.business.neighbourhood === "hsr-layout")).toBe(true);
  });
  it("filters by category and neighbourhood", () => {
    const r = searchPlaces(DEMO_BUSINESSES, { category: "breweries", neighbourhood: "indiranagar" });
    expect(r.map((x) => x.business.slug)).toEqual(["toit-indiranagar"]);
  });
  it("quiet cafe uses ambience synonyms", () => {
    const r = searchPlaces(DEMO_BUSINESSES, { text: "peaceful cafe" });
    expect(r[0].business.categories).toContain("cafes");
  });
  it("sorts by distance when near is given", () => {
    const r = searchPlaces(DEMO_BUSINESSES, { near: { lat: 12.9719, lng: 77.6412 }, limit: 3 });
    expect(r[0].distanceKm!).toBeLessThanOrEqual(r[1].distanceKm!);
  });
});

describe("what to order", () => {
  const toit = demoBusinessBySlug("toit-indiranagar")!;
  it("hides alcohol unless the user opted in", () => {
    expect(whatToOrder(toit).length).toBe(0);
  });
  it("light beer preference ranks light beers first", () => {
    const picks = whatToOrder(toit, { includeAlcohol: true, beerProfiles: ["light"] });
    expect(picks[0].item.beerProfiles).toContain("light");
    expect(picks.at(-1)!.item.name).toMatch(/IPA|sampler/);
  });
  it("veg diet filters non-veg", () => {
    const meghana = demoBusinessBySlug("meghana-foods-koramangala")!;
    expect(whatToOrder(meghana, { diet: "veg" }).every((p) => p.item.isVeg !== false)).toBe(true);
  });
});

describe("traffic", () => {
  it("heuristic estimate is clearly labelled", () => {
    const j = estimateJourney({ label: "Whitefield", lat: 12.9698, lng: 77.75 }, { label: "Indiranagar", lat: 12.9719, lng: 77.6412 });
    expect(j.provenance).toBe("estimated");
    expect(j.confidence).toBe("low");
    expect(j.options).toHaveLength(3);
    expect(j.notes.join(" ")).toMatch(/not live/);
  });
  it("recommends waiting only for a meaningful saving", () => {
    const base = Date.parse("2026-12-15T12:00:00Z");
    const mk = (key: "now" | "plus30" | "plus60", off: number, d: number) => ({ key, label: key, departureTime: new Date(base + off * 60000).toISOString(), durationMins: d, baseDurationMins: 30, distanceKm: 15, trafficLevel: "moderate" as const });
    expect(recommendDeparture([mk("now", 0, 60), mk("plus30", 30, 55), mk("plus60", 60, 50)]).key).toBe("now");
    expect(recommendDeparture([mk("now", 0, 80), mk("plus30", 30, 50), mk("plus60", 60, 45)]).key).toBe("plus60");
  });
  it("haversine is sane", () => {
    expect(haversineKm({ lat: 12.9698, lng: 77.75 }, { lat: 12.9719, lng: 77.6412 })).toBeGreaterThan(10);
  });
});

describe("intent", () => {
  it("parses from/to traffic", () => {
    const i = parseIntent("What is the best time to leave Whitefield for Indiranagar? from Whitefield to Indiranagar");
    expect(i.kind).toBe("traffic");
    expect(i.from).toBe("whitefield");
    expect(i.to).toBe("indiranagar");
  });
  it("parses budget, hours, rain", () => {
    const i = parseIntent("I am in Koramangala. I have three hours, it is raining and my budget is ₹1,000. 3 hours");
    expect(i.budget).toBe(1000);
    expect(i.raining).toBe(true);
    expect(i.neighbourhood).toBe("koramangala");
  });
  it("parses beer order question", () => {
    const i = parseIntent("Which beer should I try at Toit if I prefer light beer?");
    expect(i.kind).toBe("order");
    expect(i.beerProfiles).toContain("light");
  });
});

describe("hours + workflow", () => {
  it("unknown hours return null, never a guess", () => {
    expect(isOpenAt([])).toBeNull();
  });
  it("handles past-midnight", () => {
    // Saturday 01:00 IST = Friday 19:30 UTC
    const d = new Date("2026-12-18T19:30:00Z");
    expect(isOpenAt([{ day: 5, open: "18:00", close: "02:00" }], d)).toBe(true);
  });
  it("enforces verification workflow", () => {
    expect(canTransition("draft", "published")).toBe(false);
    expect(canTransition("verified", "published")).toBe(true);
  });
});

describe("intent keyword boundaries", () => {
  it("does not read area names as categories", () => {
    expect(parseIntent("best dosa near Malleshwaram?").category).toBeUndefined();
    expect(parseIntent("coffee in Indiranagar").category).toBe("cafes");
    expect(parseIntent("a good mall in Whitefield").category).toBe("shopping");
    expect(parseIntent("craft beer in Koramangala").category).toBe("breweries");
  });
});
