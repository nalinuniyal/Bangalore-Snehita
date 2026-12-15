import Link from "next/link";
import { neighbourhoodBySlug, priceLabel, type CategorySlug } from "@snehita/shared";
import { Badge } from "./ui/primitives";
import { PlaceArt } from "./place-art";

export interface PlaceCardData {
  slug: string;
  name: string;
  neighbourhood: string;
  categories: CategorySlug[];
  priceLevel: number;
  shortDescription: string;
  isDemo: boolean;
  accent?: string;
  distanceKm?: number;
  openNow?: boolean | null;
  matchedItems?: string[];
}

export function PlaceCard({ p, compact }: { p: PlaceCardData; compact?: boolean }) {
  const nb = neighbourhoodBySlug(p.neighbourhood);
  return (
    <Link href={`/place/${p.slug}`} className="glass glass-hover focus-ring group flex flex-col overflow-hidden rounded-2xl">
      <PlaceArt name={p.name} accent={p.accent} category={p.categories[0]} className={compact ? "h-24" : "h-32"} />
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[15px] font-semibold leading-tight text-fg group-hover:text-gradient">{p.name}</h3>
          <span className="text-xs font-medium text-muted" aria-label={`Price level ${p.priceLevel} of 4`}>
            {priceLabel(p.priceLevel)}
          </span>
        </div>
        <p className="text-xs text-subtle">
          {nb?.name ?? p.neighbourhood}
          {p.distanceKm !== undefined && ` · ${p.distanceKm < 1 ? `${Math.round(p.distanceKm * 1000)} m` : `${p.distanceKm.toFixed(1)} km`}`}
        </p>
        {!compact && <p className="line-clamp-2 text-sm text-muted">{p.shortDescription}</p>}
        {p.matchedItems && p.matchedItems.length > 0 && (
          <p className="text-xs text-cyan">Matches: {p.matchedItems.slice(0, 3).join(", ")}</p>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {p.openNow === true && <Badge tone="success">Open now</Badge>}
          {p.openNow === null && !compact && <Badge title="Opening hours not verified">Hours unverified</Badge>}
          {p.isDemo && <Badge tone="warning" title="Demo data, not yet verified">Demo</Badge>}
        </div>
      </div>
    </Link>
  );
}
