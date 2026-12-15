import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bus, Car, Clock, ExternalLink, Globe, MapPin, ParkingCircle, Phone, Sparkles, Star, Users } from "lucide-react";
import { categoryBySlug, haversineKm, isOpenAt, neighbourhoodBySlug, priceLabel } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { toCard } from "@/lib/place-view";
import { PlaceArt } from "@/components/place-art";
import { PlaceActions } from "@/components/place-actions";
import { OrderAdvisor } from "@/components/order-advisor";
import { LazyMap } from "@/components/map-view-lazy";
import { PlaceCard } from "@/components/place-card";
import { DemoNotice, ProvenanceBadge, StatusBadge } from "@/components/provenance";
import { Badge, ButtonLink, Card, SectionHeader } from "@/components/ui/primitives";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = await (await getRepository()).getBusiness(slug);
  return b ? { title: b.name, description: b.shortDescription } : { title: "Place not found" };
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const repo = await getRepository();
  const b = await repo.getBusiness(slug);
  if (!b) notFound();
  const all = await repo.listBusinesses();
  const nb = neighbourhoodBySlug(b.neighbourhood);
  const curated = (b.nearbyAlternatives ?? []).map((s) => all.find((x) => x.slug === s)).filter((x): x is NonNullable<typeof x> => !!x);
  const geo = all
    .filter((x) => x.slug !== b.slug && !curated.some((c) => c.slug === x.slug))
    .map((x) => ({ x, d: haversineKm(b, x) }))
    .filter((r) => r.d < 3)
    .sort((a, c) => a.d - c.d)
    .slice(0, Math.max(0, 4 - curated.length));
  const alternatives = [...curated.map((x) => ({ x, d: haversineKm(b, x) })), ...geo];
  const openNow = isOpenAt(b.hours);
  const gmaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name}, ${b.address}`)}`;
  const isBrewery = b.categories.includes("breweries");

  return (
    <article className="mx-auto flex max-w-5xl flex-col gap-6">
      {/* Hero */}
      <Card className="overflow-hidden">
        <PlaceArt name={b.name} accent={b.accent} category={b.categories[0]} size="lg" className="h-44 sm:h-56" />
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link href={`/neighbourhoods/${b.neighbourhood}`} className="inline-flex items-center gap-1 text-cyan hover:underline">
              <MapPin className="size-3.5" /> {nb?.name ?? b.neighbourhood}
            </Link>
            <span className="text-subtle">·</span>
            {b.categories.map((c) => (
              <Link key={c} href={`/explore?category=${c}`} className="text-muted hover:text-fg">
                {categoryBySlug(c)?.emoji} {categoryBySlug(c)?.name}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{b.name}</h1>
              <p className="mt-1 max-w-2xl text-muted">{b.shortDescription}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="text-sm">{priceLabel(b.priceLevel)}</Badge>
              <StatusBadge value={b.status} />
              {openNow === true && <Badge tone="success">Open now</Badge>}
              {openNow === false && <Badge tone="danger">Closed now</Badge>}
            </div>
          </div>
          {b.isDemo && <DemoNotice />}
          <PlaceActions id={b.id} slug={b.slug} name={b.name} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-6">
          {/* Why visit */}
          <Card className="relative overflow-hidden p-5 sm:p-6">
            <div className="absolute -right-10 -top-10 size-40 rounded-full bg-purple/20 blur-3xl" aria-hidden />
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-purple">
              <Sparkles className="size-4" /> Why should you visit?
            </p>
            <p className="relative text-[15px] leading-relaxed text-fg">{b.whyVisit}</p>
            {b.signatureExperiences.length > 0 && (
              <ul className="relative mt-4 flex flex-wrap gap-2">
                {b.signatureExperiences.map((s) => (
                  <li key={s} className="rounded-full border border-purple/30 bg-purple-soft px-3 py-1 text-sm">
                    ✦ {s}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* What to order */}
          <Card className="p-5 sm:p-6">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-cyan">What should I order?</p>
            <p className="mb-4 text-sm text-muted">
              Tell us a little about you. Picks come only from the menu we have on record{isBrewery ? ", and drinks are filtered by beer style" : ""}.
            </p>
            <OrderAdvisor business={b} />
          </Card>

          {/* Tips */}
          <Card className="p-5 sm:p-6">
            <SectionHeader title="Insider tips" subtitle="Small things that make a visit better" />
            {b.tips.length ? (
              <ul className="flex flex-col gap-2">
                {b.tips.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 rounded-xl border border-line p-3 text-sm">
                    <span>{t.text}</span>
                    <ProvenanceBadge value={t.provenance} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No tips yet. Community tips arrive in Phase 3.</p>
            )}
          </Card>
        </div>

        {/* Practical info */}
        <aside className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 p-5 text-sm">
            <h2 className="font-display font-semibold">Plan your visit</h2>
            <p className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-subtle" /> {b.address}
            </p>
            <div className="flex gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-subtle" />
              {b.hours.length ? (
                <div>
                  <ul className="grid grid-cols-[auto_1fr] gap-x-3">
                    {b.hours.map((h, i) => (
                      <li key={i} className="contents">
                        <span className="text-subtle">{DAYS[h.day]}</span>
                        <span>
                          {h.open}–{h.close}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {!b.hoursVerified && <p className="text-xs text-warning">Hours not verified</p>}
                </div>
              ) : (
                <span className="text-muted">Opening hours not verified. Please check before you go.</span>
              )}
            </div>
            {b.bestTimeToVisit && (
              <p className="flex gap-2">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-subtle" /> <span><strong className="font-medium">Best time:</strong> {b.bestTimeToVisit}</span>
              </p>
            )}
            {b.crowdInsights && (
              <p className="flex gap-2">
                <Users className="mt-0.5 size-4 shrink-0 text-subtle" /> <span><strong className="font-medium">Crowds:</strong> {b.crowdInsights}</span>
              </p>
            )}
            {b.parking && (
              <p className="flex gap-2">
                <ParkingCircle className="mt-0.5 size-4 shrink-0 text-subtle" /> {b.parking}
              </p>
            )}
            {b.metro && (
              <p className="flex gap-2">
                <Bus className="mt-0.5 size-4 shrink-0 text-subtle" /> <span>Metro: {b.metro.station}{b.metro.note ? ` (${b.metro.note})` : ""}</span>
              </p>
            )}
            {b.phone && (
              <a href={`tel:${b.phone}`} className="flex gap-2 text-cyan hover:underline">
                <Phone className="mt-0.5 size-4 shrink-0" /> {b.phone}
              </a>
            )}
            {b.website && (
              <a href={b.website} target="_blank" rel="noreferrer" className="flex gap-2 text-cyan hover:underline">
                <Globe className="mt-0.5 size-4 shrink-0" /> Official website
              </a>
            )}
            <div className="flex gap-2">
              <Star className="mt-0.5 size-4 shrink-0 text-subtle" />
              {b.rating ? (
                <span>
                  {b.rating.value.toFixed(1)} / 5{b.rating.count ? ` (${b.rating.count} ratings)` : ""} · <span className="text-subtle">{b.rating.source}</span>
                </span>
              ) : (
                <span className="text-muted">No attributed rating yet</span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-2">
              <ButtonLink href={`/traffic?to=${b.slug}`} className="flex-1">
                <Car className="size-4" /> When should I leave?
              </ButtonLink>
              <a href={gmaps} target="_blank" rel="noreferrer" className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-line-strong px-3 py-2.5 text-sm hover:bg-surface-strong">
                Directions <ExternalLink className="size-3.5" />
              </a>
            </div>
          </Card>

          <LazyMap className="h-64" points={[{ slug: b.slug, name: b.name, lat: b.lat, lng: b.lng, highlight: true }, ...alternatives.map(({ x }) => ({ slug: x.slug, name: x.name, lat: x.lat, lng: x.lng }))]} />
          {b.isDemo && <p className="text-xs text-subtle">Map pin is approximate (demo data).</p>}

          <Card className="p-4 text-xs text-subtle">
            <p className="mb-1 font-semibold text-muted">Sources & verification</p>
            <ul className="list-inside list-disc">
              {b.sources.map((s, i) => (
                <li key={i}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer" className="hover:text-fg">
                      {s.label}
                    </a>
                  ) : (
                    s.label
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-2">Last verified: {b.lastVerifiedAt ? new Date(b.lastVerifiedAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "not yet verified"}</p>
            <p className="mt-1">Photos will appear once a licensed image source is connected.</p>
          </Card>
        </aside>
      </div>

      {alternatives.length > 0 && (
        <section>
          <SectionHeader title="What else is nearby?" subtitle="Alternatives if it's crowded, or for your next stop" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {alternatives.map(({ x, d }) => (
              <PlaceCard key={x.slug} p={toCard(x, { distanceKm: d })} compact />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
