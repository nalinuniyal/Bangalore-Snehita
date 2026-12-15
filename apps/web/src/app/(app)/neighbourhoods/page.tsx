import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/data";
import { LazyMap } from "@/components/map-view-lazy";
import { Badge } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Neighbourhoods" };

export default async function NeighbourhoodsPage() {
  const repo = await getRepository();
  const [nbs, places] = await Promise.all([repo.listNeighbourhoods(), repo.listBusinesses()]);
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Neighbourhood <span className="text-gradient">guide</span>
        </h1>
        <p className="text-sm text-muted">Every part of Bengaluru has its own rhythm. Pick one to dive in.</p>
      </div>
      <LazyMap className="h-[340px]" points={nbs.map((n) => ({ name: n.name, lat: n.lat, lng: n.lng, subtitle: n.tagline }))} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {nbs.map((n) => {
          const count = places.filter((p) => p.neighbourhood === n.slug).length;
          return (
            <Link key={n.slug} href={`/neighbourhoods/${n.slug}`} className="glass glass-hover focus-ring flex flex-col gap-2 rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-semibold">{n.name}</p>
                  <p className="text-xs text-subtle">{n.nameKn}</p>
                </div>
                <Badge tone={count ? "cyan" : "neutral"}>{count} place{count === 1 ? "" : "s"}</Badge>
              </div>
              <p className="text-sm text-muted">{n.tagline}</p>
              <div className="mt-auto flex flex-wrap gap-1">
                {n.vibes.map((v) => (
                  <span key={v} className="rounded-full bg-surface-strong px-2 py-0.5 text-[11px] text-subtle">
                    #{v}
                  </span>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
