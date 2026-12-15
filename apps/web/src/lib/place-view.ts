import { isOpenAt, type Business } from "@snehita/shared";
import type { PlaceCardData } from "@/components/place-card";

export const toCard = (b: Business, extra: Partial<PlaceCardData> = {}): PlaceCardData => ({
  slug: b.slug,
  name: b.name,
  neighbourhood: b.neighbourhood,
  categories: b.categories,
  priceLevel: b.priceLevel,
  shortDescription: b.shortDescription,
  isDemo: b.isDemo,
  accent: b.accent,
  openNow: isOpenAt(b.hours),
  ...extra,
});
