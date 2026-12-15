import type { Metadata } from "next";
import Link from "next/link";
import { List, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, NEIGHBOURHOODS, neighbourhoodBySlug, searchPlaces, type CategorySlug } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { toCard } from "@/lib/place-view";
import { SearchBar } from "@/components/search-bar";
import { PlaceCard } from "@/components/place-card";
import { LazyMap } from "@/components/map-view-lazy";
import { ButtonLink, ChipLink, EmptyState } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Explore Bangalore" };

type SP = { q?: string; nb?: string; category?: string; veg?: string; maxPrice?: string; openNow?: string; sort?: string; view?: string; ambience?: string };

const AMBIENCES = ["quiet", "lively", "heritage", "outdoor", "indoor", "late-night", "relaxed"];

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const repo = await getRepository();
  const nb = neighbourhoodBySlug(sp.nb);
  const results = searchPlaces(await repo.listBusinesses(), {
    text: sp.q,
    neighbourhood: nb?.slug,
    category: CATEGORIES.some((c) => c.slug === sp.category) ? (sp.category as CategorySlug) : undefined,
    veg: sp.veg === "1" || undefined,
    maxPriceLevel: sp.maxPrice ? Number(sp.maxPrice) : undefined,
    openNow: sp.openNow === "1" || undefined,
    ambience: sp.ambience,
    sort: sp.sort === "price" ? "price" : sp.sort === "distance" && nb ? "distance" : "relevance",
    near: sp.sort === "distance" && nb ? { lat: nb.lat, lng: nb.lng } : undefined,
  });

  const href = (patch: Partial<SP>) => {
    const next = { ...sp, ...patch };
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v !== undefined && v !== "") as [string, string][]);
    return `/explore${qs.size ? `?${qs}` : ""}`;
  };
  const toggle = (k: keyof SP, v: string) => href({ [k]: sp[k] === v ? undefined : v });
  const view = sp.view === "map" ? "map" : "list";
  const activeFilters = (["q", "nb", "category", "veg", "maxPrice", "openNow", "ambience"] as const).filter((k) => sp[k]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Explore <span className="text-gradient">{nb ? nb.name : "Bengaluru"}</span>
        </h1>
        <p className="text-sm text-muted">{nb ? nb.tagline : "Filter by neighbourhood, category, budget and vibe."}</p>
      </div>
      <SearchBar initial={sp.q ?? ""} key={sp.q ?? ""} />

      {/* Neighbourhoods */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Neighbourhood filter">
        <ChipLink href={href({ nb: undefined })} active={!nb}>
          All areas
        </ChipLink>
        {NEIGHBOURHOODS.map((n) => (
          <ChipLink key={n.slug} href={toggle("nb", n.slug)} active={nb?.slug === n.slug}>
            {n.name}
          </ChipLink>
        ))}
      </div>

      {/* Categories */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Category filter">
        {CATEGORIES.map((c) => (
          <ChipLink key={c.slug} href={toggle("category", c.slug)} active={sp.category === c.slug}>
            <span aria-hidden>{c.emoji}</span> {c.name}
          </ChipLink>
        ))}
      </div>

      {/* Filters */}
      <details className="glass rounded-2xl p-3 [&_summary::-webkit-details-marker]:hidden" open={!!(sp.veg || sp.maxPrice || sp.openNow || sp.ambience || sp.sort)}>
        <summary className="focus-ring flex cursor-pointer items-center gap-2 rounded-lg text-sm font-medium">
          <SlidersHorizontal className="size-4 text-purple" /> More filters
        </summary>
        <div className="mt-3 flex flex-col gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-20 text-subtle">Budget</span>
            {[1, 2, 3, 4].map((p) => (
              <ChipLink key={p} href={toggle("maxPrice", String(p))} active={sp.maxPrice === String(p)}>
                up to {"₹".repeat(p)}
              </ChipLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-20 text-subtle">Vibe</span>
            {AMBIENCES.map((a) => (
              <ChipLink key={a} href={toggle("ambience", a)} active={sp.ambience === a}>
                {a}
              </ChipLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-20 text-subtle">Options</span>
            <ChipLink href={toggle("veg", "1")} active={sp.veg === "1"}>
              🥬 Veg-friendly
            </ChipLink>
            <ChipLink href={toggle("openNow", "1")} active={sp.openNow === "1"}>
              Open now
            </ChipLink>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-20 text-subtle">Sort</span>
            <ChipLink href={href({ sort: undefined })} active={!sp.sort}>
              Best match
            </ChipLink>
            <ChipLink href={href({ sort: "price" })} active={sp.sort === "price"}>
              Price: low first
            </ChipLink>
            {nb && (
              <ChipLink href={href({ sort: "distance" })} active={sp.sort === "distance"}>
                Distance from {nb.name}
              </ChipLink>
            )}
          </div>
          {sp.openNow === "1" && <p className="text-xs text-subtle">“Open now” hides only places whose verified hours say they're closed. Places with unverified hours are still shown.</p>}
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>
            {results.length} place{results.length === 1 ? "" : "s"}
          </span>
          {activeFilters.length > 0 && (
            <Link href="/explore" className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs hover:text-fg">
              <X className="size-3" /> Clear filters
            </Link>
          )}
        </div>
        <div className="flex rounded-xl border border-line bg-surface p-1" role="group" aria-label="View">
          <Link href={href({ view: undefined })} aria-current={view === "list" ? "true" : undefined} className={`focus-ring flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${view === "list" ? "bg-purple-soft text-fg" : "text-muted"}`}>
            <List className="size-4" /> List
          </Link>
          <Link href={href({ view: "map" })} aria-current={view === "map" ? "true" : undefined} className={`focus-ring flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${view === "map" ? "bg-purple-soft text-fg" : "text-muted"}`}>
            <MapIcon className="size-4" /> Map
          </Link>
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon="🔭"
          title="Nothing matches those filters yet"
          body={sp.q ? `We couldn't find “${sp.q}”${nb ? ` in ${nb.name}` : ""}. We'd rather show nothing than make something up.` : "Try widening the area or removing a filter."}
          action={
            <div className="flex gap-2">
              <ButtonLink href="/explore" variant="outline">
                Clear filters
              </ButtonLink>
              {sp.q && <ButtonLink href={`/ai?q=${encodeURIComponent(sp.q)}`}>Ask Snehita</ButtonLink>}
            </div>
          }
        />
      ) : view === "map" ? (
        <LazyMap className="h-[60vh]" points={results.map((r) => ({ slug: r.business.slug, name: r.business.name, lat: r.business.lat, lng: r.business.lng, subtitle: r.business.shortDescription }))} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((r) => (
            <PlaceCard key={r.business.slug} p={toCard(r.business, { distanceKm: r.distanceKm, matchedItems: r.matchedItems.map((m) => m.name) })} />
          ))}
        </div>
      )}
    </div>
  );
}
