import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bot, Car, Train } from "lucide-react";
import { CATEGORIES, neighbourhoodBySlug } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { getWeather } from "@/lib/providers/weather";
import { toCard } from "@/lib/place-view";
import { PlaceCard } from "@/components/place-card";
import { WeatherCard } from "@/components/weather-card";
import { LazyMap } from "@/components/map-view-lazy";
import { ButtonLink, Card, ChipLink, EmptyState, SectionHeader } from "@/components/ui/primitives";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const nb = neighbourhoodBySlug((await params).slug);
  return { title: nb ? `${nb.name} guide` : "Neighbourhood" };
}

export default async function NeighbourhoodPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const repo = await getRepository();
  const nb = (await repo.listNeighbourhoods()).find((n) => n.slug === slug);
  if (!nb) notFound();
  const [places, weather] = await Promise.all([repo.listBusinesses(), getWeather(nb)]);
  const here = places.filter((p) => p.neighbourhood === nb.slug);
  const cats = CATEGORIES.filter((c) => here.some((p) => p.categories.includes(c.slug)));
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="relative overflow-hidden p-6">
          <div className="absolute -right-12 -top-12 size-48 rounded-full bg-purple/25 blur-3xl" aria-hidden />
          <p className="text-sm text-subtle">{nb.nameKn}</p>
          <h1 className="font-display text-4xl font-bold tracking-tight">{nb.name}</h1>
          <p className="mt-1 text-lg text-gradient font-medium">{nb.tagline}</p>
          <p className="mt-3 max-w-2xl text-muted">{nb.description}</p>
          {nb.metroStations.length > 0 && (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <Train className="size-4 text-cyan" /> Metro: {nb.metroStations.join(", ")}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <ButtonLink href={`/ai?q=${encodeURIComponent(`Plan a few hours in ${nb.name}`)}`}>
              <Bot className="size-4" /> Plan a few hours here
            </ButtonLink>
            <ButtonLink href={`/traffic?to=${nb.slug}`} variant="outline">
              <Car className="size-4" /> Getting here
            </ButtonLink>
          </div>
        </Card>
        <WeatherCard w={weather} place={nb.name} />
      </div>

      {cats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <ChipLink key={c.slug} href={`/explore?nb=${nb.slug}&category=${c.slug}`}>
              {c.emoji} {c.name}
            </ChipLink>
          ))}
        </div>
      )}

      <section>
        <SectionHeader title={`Places in ${nb.name}`} subtitle={`${here.length} on our map so far`} action={<Link href={`/explore?nb=${nb.slug}&view=map`} className="text-sm text-cyan hover:underline">Map view</Link>} />
        {here.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {here.map((b) => (
              <PlaceCard key={b.slug} p={toCard(b)} />
            ))}
          </div>
        ) : (
          <EmptyState icon="🌱" title={`We're still mapping ${nb.name}`} body="No places are published here yet. We'd rather show nothing than guess. Ask Snehita for nearby areas." action={<ButtonLink href={`/explore`}>Explore other areas</ButtonLink>} />
        )}
      </section>
      <LazyMap className="h-72" points={here.length ? here.map((b) => ({ slug: b.slug, name: b.name, lat: b.lat, lng: b.lng })) : [{ name: nb.name, lat: nb.lat, lng: nb.lng }]} zoom={14} />
    </div>
  );
}
