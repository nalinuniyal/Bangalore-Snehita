"use client";
import { useEffect, useState } from "react";
import { neighbourhoodBySlug } from "@snehita/shared";
import { useUserLocation } from "@/hooks/use-location";
import { PlaceCard, type PlaceCardData } from "./place-card";
import { EmptyState, SectionHeader, Skeleton } from "./ui/primitives";
import Link from "next/link";

export function NearbyRail() {
  const { loc } = useUserLocation();
  const [items, setItems] = useState<PlaceCardData[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const nb = neighbourhoodBySlug(loc.neighbourhood);
    const lat = loc.lat ?? nb?.lat;
    const lng = loc.lng ?? nb?.lng;
    setItems(null);
    setError(false);
    fetch(`/api/places?lat=${lat}&lng=${lng}&radius=6&limit=8&sort=distance`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.results))
      .catch(() => setError(true));
  }, [loc.neighbourhood, loc.lat, loc.lng]);
  const name = neighbourhoodBySlug(loc.neighbourhood)?.name;
  return (
    <section>
      <SectionHeader
        title={`Near ${loc.source === "gps" ? "you" : name}`}
        subtitle="Within about 6 km, closest first"
        action={
          <Link href={`/explore?nb=${loc.neighbourhood}`} className="text-sm text-cyan hover:underline">
            Explore {name}
          </Link>
        }
      />
      {error ? (
        <EmptyState title="Couldn't load nearby places" body="Check your connection and try again." />
      ) : items === null ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon="🗺️" title={`Nothing on our map near ${name} yet`} body="We're still adding places here. Try a neighbouring area, or suggest a spot from the place page's report button." />
      ) : (
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
          {items.slice(0, 8).map((p) => (
            <div key={p.slug} className="w-[220px] shrink-0 snap-start md:w-auto">
              <PlaceCard p={p} compact />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
