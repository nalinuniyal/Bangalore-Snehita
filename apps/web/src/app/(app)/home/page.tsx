import type { Metadata } from "next";
import Link from "next/link";
import { Bot, CalendarDays, Gem, MessagesSquare, Mountain, Sparkles } from "lucide-react";
import { BRAND, dayPart, greetingFor, isWeekend, istNow, type CategorySlug } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";
import { getWeather } from "@/lib/providers/weather";
import { toCard } from "@/lib/place-view";
import { SearchBar } from "@/components/search-bar";
import { LocationPicker } from "@/components/location-picker";
import { WeatherCard } from "@/components/weather-card";
import { TrafficQuick } from "@/components/traffic-quick";
import { NearbyRail } from "@/components/nearby-rail";
import { PlaceCard } from "@/components/place-card";
import { Badge, Card, EmptyState, SectionHeader } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Home" };
export const dynamic = "force-dynamic";

const PROMPTS = [
  "Plan my evening",
  "Best places near me",
  "How do I avoid Bangalore traffic today?",
  "Find hidden gems",
  "Best food nearby",
  "Weekend planner",
  "Date night ideas under ₹2,000",
  "What is happening today?",
];

const ESCAPES = ["Nandi Hills", "Mysuru", "Coorg (Kodagu)", "Chikkamagaluru", "Sakleshpur", "Shivanasamudra", "Lepakshi", "Skandagiri"];

export default async function HomePage() {
  const [user, repo, weather] = await Promise.all([getSessionUser(), getRepository(), getWeather(BRAND.cityCenter)]);
  const all = await repo.listBusinesses();
  const part = dayPart();
  const weekend = isWeekend();
  const raining = weather.isRaining;

  // Context-aware "right now" picks: time of day + weather. Deterministic and explainable.
  const nowCats: { cats: CategorySlug[]; why: string } =
    raining
      ? { cats: ["shopping", "cafes", "restaurants"], why: "It's raining, so we're keeping it indoors" }
      : part === "early-morning" || part === "morning"
        ? { cats: ["restaurants", "parks"], why: "Morning: legendary breakfasts and green walks" }
        : part === "afternoon"
          ? { cats: ["cafes", "shopping", "attractions"], why: "Afternoon: coffee, culture and a wander" }
          : { cats: ["breweries", "nightlife", "street-food", "restaurants"], why: weekend ? "Weekend evening: the city comes alive" : "Evening: unwind like a local" };
  const morningFood = part === "early-morning" || part === "morning";
  const rightNow = all
    .filter((b) => b.categories.some((c) => nowCats.cats.includes(c)))
    .filter((b) => (morningFood && b.categories.includes("restaurants") ? b.cuisines.includes("Tiffin") : true))
    .filter((b) => (raining ? !b.ambience.includes("outdoor") && !b.ambience.includes("street") : true))
    .slice(0, 4);
  const gems = all.filter((b) => b.categories.includes("hidden-gems")).slice(0, 4);
  const food = all.filter((b) => b.categories.some((c) => c === "restaurants" || c === "street-food" || c === "breweries")).slice(0, 4);

  const { hour } = istNow();
  const pulse = [
    raining ? "🌧️ Rain reported now: allow extra travel time and expect slower roads." : weather.provenance === "live" ? `🌤️ ${weather.condition}, ${weather.tempC}°C in the city centre.` : "🌤️ Live weather unavailable right now.",
    !weekend && ((hour >= 8 && hour < 11) || (hour >= 17 && hour < 21))
      ? "🚗 Weekday peak hours: roads are typically at their busiest (typical pattern, not live)."
      : "🚗 Outside typical weekday peak hours (typical pattern, not live).",
    weekend ? "🎉 It's the weekend: breakfast queues at classic tiffin rooms are usually longer." : "💼 Weekday: a good time to beat the queues at the classics.",
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      {/* Greeting + search */}
      <section className="animate-rise">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{user ? `Hey ${user.displayName.split(" ")[0]}!` : "Hey there!"}</p>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{greetingFor()}</h1>
          </div>
          <LocationPicker />
        </div>
        <SearchBar />
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {PROMPTS.map((p) => (
            <Link key={p} href={`/ai?q=${encodeURIComponent(p)}`} className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted transition hover:border-purple/50 hover:text-fg">
              <Sparkles className="size-3.5 text-purple" /> {p}
            </Link>
          ))}
        </div>
      </section>

      {/* Widgets */}
      <section className="grid gap-4 md:grid-cols-3">
        <WeatherCard w={weather} place="City centre" />
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-subtle">City pulse</p>
            <span className="flex items-center gap-1.5 text-[11px] text-subtle">
              <span className="size-1.5 rounded-full bg-success pulse-dot" /> now
            </span>
          </div>
          <ul className="flex flex-col gap-2 text-sm text-muted">
            {pulse.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Card>
        <TrafficQuick />
      </section>

      {/* AI entry */}
      <Link href="/ai" className="glass glass-hover focus-ring group relative overflow-hidden rounded-2xl p-5">
        <div className="absolute -right-10 -top-16 size-48 rounded-full bg-purple/25 blur-3xl" aria-hidden />
        <div className="relative flex items-center gap-4">
          <div className="btn-primary grid size-12 shrink-0 place-items-center rounded-2xl shadow-glow">
            <Bot className="size-6 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold">Ask Snehita anything</p>
            <p className="text-sm text-muted">“I'm in Koramangala, it's raining, I have 3 hours and ₹1,000. What can I do?”</p>
          </div>
          <span className="ml-auto hidden text-sm text-cyan group-hover:underline sm:block">Start chatting →</span>
        </div>
      </Link>

      {/* Right now */}
      <section>
        <SectionHeader title="Snehita's picks for right now" subtitle={nowCats.why} action={<Link href="/explore" className="text-sm text-cyan hover:underline">See more</Link>} />
        {rightNow.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {rightNow.map((b) => (
              <PlaceCard key={b.slug} p={toCard(b)} />
            ))}
          </div>
        ) : (
          <EmptyState title="No picks for this moment yet" body="Our team is still adding places. Explore by category instead." />
        )}
      </section>

      <NearbyRail />

      {/* Things to do today */}
      <section>
        <SectionHeader title="Things to do today" subtitle="Jump into a category" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["parks", "🌳", "Green escapes"],
              ["street-food", "🥟", "Street food crawl"],
              ["attractions", "🏛️", "Heritage & landmarks"],
              ["shopping", "🛍️", "Markets & books"],
            ] as const
          ).map(([c, e, t]) => (
            <Link key={c} href={`/explore?category=${c}`} className="glass glass-hover focus-ring flex items-center gap-3 rounded-2xl p-4">
              <span className="text-2xl">{e}</span>
              <span className="font-medium">{t}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Food */}
      <section>
        <SectionHeader title="Food & drinks" subtitle="Dosas, biryani and brewpubs" action={<Link href="/food" className="text-sm text-cyan hover:underline">Food guide</Link>} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {food.map((b) => (
            <PlaceCard key={b.slug} p={toCard(b)} compact />
          ))}
        </div>
      </section>

      {/* Gems */}
      <section>
        <SectionHeader title={<span className="inline-flex items-center gap-2"><Gem className="size-4 text-purple" /> Hidden gems</span>} subtitle="Where locals actually go" action={<Link href="/explore?category=hidden-gems" className="text-sm text-cyan hover:underline">All gems</Link>} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {gems.map((b) => (
            <PlaceCard key={b.slug} p={toCard(b)} compact />
          ))}
        </div>
      </section>

      {/* Events, escapes, community */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display font-semibold"><CalendarDays className="size-4 text-cyan" /> Events this weekend</h3>
            <Badge tone="purple">Phase 2</Badge>
          </div>
          <p className="text-sm text-muted">We only list events from attributed sources, and none is connected yet, so you won&apos;t see made-up gigs here.</p>
        </Card>
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display font-semibold"><Mountain className="size-4 text-cyan" /> Weekend escapes</h3>
            <Badge tone="purple">Coming soon</Badge>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ESCAPES.map((e) => (
              <Link key={e} href={`/ai?q=${encodeURIComponent(`Plan a weekend trip to ${e} from Bangalore`)}`} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:text-fg">
                {e}
              </Link>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display font-semibold"><MessagesSquare className="size-4 text-cyan" /> Community updates</h3>
            <Badge tone="purple">Phase 3</Badge>
          </div>
          <p className="text-sm text-muted">Ask Bangalore, local tips and neighbourhood discussions are on the way. Spotted something outdated? Use “Report” on any place.</p>
        </Card>
      </section>
    </div>
  );
}
