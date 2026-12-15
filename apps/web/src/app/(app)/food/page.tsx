import type { Metadata } from "next";
import Link from "next/link";
import { searchPlaces, type Business } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { toCard } from "@/lib/place-view";
import { PlaceCard } from "@/components/place-card";
import { SearchBar } from "@/components/search-bar";
import { Badge, Card, ChipLink, EmptyState, SectionHeader } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Food & drink" };

const QUICK = ["dosa", "idli", "biryani", "filter coffee", "beer", "kebab", "dessert", "andhra meals", "street food"];

const COLLECTIONS: { title: string; subtitle: string; filter: (b: Business) => boolean; href: string }[] = [
  { title: "Breakfast legends", subtitle: "Tiffin rooms Bengaluru wakes up for", filter: (b) => b.cuisines.includes("Tiffin"), href: "/explore?q=breakfast" },
  { title: "Brewpubs", subtitle: "House-brewed beer (21+ only)", filter: (b) => b.categories.includes("breweries"), href: "/explore?category=breweries" },
  { title: "Street food", subtitle: "Stall-hopping and quick bites", filter: (b) => b.categories.includes("street-food"), href: "/explore?category=street-food" },
  { title: "Spice route", subtitle: "Andhra heat and biryani debates", filter: (b) => b.cuisines.some((c) => ["Andhra", "Biryani"].includes(c)), href: "/explore?q=andhra" },
  { title: "Late-night & desserts", subtitle: "For when the night runs long", filter: (b) => b.ambience.includes("late-night") || b.cuisines.some((c) => c === "Desserts" || c === "Ice cream"), href: "/explore?q=dessert" },
  { title: "Pure veg favourites", subtitle: "Vegetarian-only kitchens", filter: (b) => b.dietary.veg && !b.dietary.nonVeg && b.menu.length > 0, href: "/explore?veg=1&category=restaurants" },
];

export default async function FoodPage({ searchParams }: { searchParams: Promise<{ dish?: string }> }) {
  const { dish } = await searchParams;
  const all = await (await getRepository()).listBusinesses();
  const dishResults = dish ? searchPlaces(all, { text: dish }).filter((r) => r.matchedItems.length > 0) : [];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Food & <span className="text-gradient">drink</span>
        </h1>
        <p className="text-sm text-muted">Signature dishes, menu-based search and what to order, grounded in real menus.</p>
      </div>

      <section>
        <SearchBar />
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="py-1.5 text-sm text-subtle">Find a dish:</span>
          {QUICK.map((q) => (
            <ChipLink key={q} href={`/food?dish=${encodeURIComponent(q)}#dish`} active={dish === q}>
              {q}
            </ChipLink>
          ))}
        </div>
      </section>

      {dish && (
        <section id="dish" className="scroll-mt-24">
          <SectionHeader title={`Where to get “${dish}”`} subtitle="Matched against menus on record" />
          {dishResults.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dishResults.map((r) => (
                <Card key={r.business.slug} hover className="p-4">
                  <Link href={`/place/${r.business.slug}`} className="focus-ring block rounded-lg">
                    <p className="font-display font-semibold">{r.business.name}</p>
                    <p className="text-xs text-subtle">{r.business.neighbourhood.replace(/-/g, " ")}</p>
                    <ul className="mt-2 flex flex-col gap-1">
                      {r.matchedItems.map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                          <span>
                            {m.isSignature && "★ "}
                            {m.name}
                          </span>
                          {m.isVeg === true && <Badge tone="success">Veg</Badge>}
                          {m.isVeg === false && <Badge tone="danger">Non-veg</Badge>}
                        </li>
                      ))}
                    </ul>
                    {r.business.isDemo && <p className="mt-2 text-xs text-warning">Demo menu data, unverified</p>}
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon="🍽️" title={`No “${dish}” on our menus yet`} body="We only show dishes that appear on menus we have on record." />
          )}
        </section>
      )}

      {COLLECTIONS.map((c) => {
        const items = all.filter(c.filter).slice(0, 4);
        if (!items.length) return null;
        return (
          <section key={c.title}>
            <SectionHeader title={c.title} subtitle={c.subtitle} action={<Link href={c.href} className="text-sm text-cyan hover:underline">See all</Link>} />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {items.map((b) => (
                <PlaceCard key={b.slug} p={toCard(b)} compact />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
