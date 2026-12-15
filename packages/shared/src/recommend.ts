import type { Audience, BeerProfile, Business, DietPreference, MenuItem } from "./types";

export interface OrderRequest {
  diet?: DietPreference;
  beerProfiles?: BeerProfile[];
  audience?: Audience;
  /** Whether the user has confirmed they are of legal drinking age (21+ in Karnataka). */
  includeAlcohol?: boolean;
}

export interface OrderPick {
  item: MenuItem;
  reasons: string[];
  score: number;
}

/**
 * "WHAT SHOULD I ORDER?" - ranks only items that exist on the stored menu.
 * Never invents dishes. Returns an empty list when there is no menu data.
 */
export function whatToOrder(b: Business, req: OrderRequest = {}): OrderPick[] {
  const picks: OrderPick[] = [];
  for (const item of b.menu) {
    if (item.isAlcoholic && !req.includeAlcohol) continue;
    if ((req.diet === "veg" || req.diet === "vegan") && item.isVeg === false) continue;
    if (req.diet === "vegan" && item.isVegan === false) continue;
    const reasons: string[] = [];
    let score = 0;
    if (item.isSignature) {
      score += 3;
      reasons.push("Signature item");
    }
    if (req.audience && item.goodFor.includes(req.audience)) {
      score += 3;
      reasons.push(audienceLabel(req.audience));
    }
    if (req.beerProfiles?.length && item.beerProfiles) {
      const overlap = item.beerProfiles.filter((p) => req.beerProfiles!.includes(p));
      if (overlap.length) {
        score += 2 * overlap.length;
        reasons.push(`Matches ${overlap.join(" + ")}`);
      } else if (item.isAlcoholic) {
        score -= 2;
      }
    }
    if (req.diet === "veg" && item.isVeg) reasons.push("Vegetarian");
    if (!item.verified) reasons.push("Menu item not yet verified");
    picks.push({ item, reasons, score });
  }
  return picks.sort((a, b) => b.score - a.score);
}

export function audienceLabel(a: Audience): string {
  return (
    {
      first_timer: "Great for first-timers",
      budget: "Budget-friendly",
      group: "Good for groups",
      date: "Date-friendly",
      light_drinker: "Easy-drinking",
      spice_lover: "For spice lovers",
      comfort: "Comfort pick",
    } as const
  )[a];
}

export function priceLabel(level: number): string {
  return "₹".repeat(Math.max(1, Math.min(4, level)));
}
