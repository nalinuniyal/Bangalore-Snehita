import Link from "next/link";
import { ArrowRight, Bot, Car, Clock, Compass, MapPinned, ShieldCheck, Sparkles, UtensilsCrossed } from "lucide-react";
import { BRAND, NEIGHBOURHOODS } from "@snehita/shared";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProvenanceBadge } from "@/components/provenance";
import { ButtonLink, Card } from "@/components/ui/primitives";
import { getSessionUser } from "@/lib/auth";

const PILLARS = [
  { icon: Sparkles, q: "WHY should I go?", a: "Insider profiles that explain what makes a place special, not just star ratings." },
  { icon: UtensilsCrossed, q: "WHAT should I order?", a: "Picks from real menus for first-timers, veggies, budgets and beer styles." },
  { icon: Clock, q: "WHEN should I leave?", a: "Leave now, in 30 or in 60 minutes, compared side by side with traffic data." },
  { icon: Compass, q: "WHAT ELSE is nearby?", a: "Alternatives when it's crowded, raining or you just want more." },
];

export default async function Landing() {
  const user = await getSessionUser();
  return (
    <div className="relative overflow-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <ButtonLink href="/home">Open app</ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" className="hidden sm:inline-flex">
                Sign in
              </ButtonLink>
              <ButtonLink href="/home">Explore free</ButtonLink>
            </>
          )}
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div className="animate-rise">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-cyan pulse-dot" /> Namma Bengaluru, now with an AI friend
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Your City.
              <br />
              Your Friend.
              <br />
              <span className="text-gradient">Your Insider.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
              Maps tell you how to get there. Delivery apps list restaurants. <strong className="text-fg">{BRAND.name}</strong> tells you why to go, what to order, when to
              leave and what else is nearby, like a local friend who's always awake.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/ai" className="px-5 py-3 text-base">
                <Bot className="size-5" /> Ask Snehita
              </ButtonLink>
              <ButtonLink href="/explore" variant="outline" className="px-5 py-3 text-base">
                Explore the city <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
            <p className="mt-4 text-xs text-subtle">No account needed to explore. Sign in to save places and preferences.</p>
          </div>

          {/* Chat preview */}
          <Card className="relative animate-rise p-5 [animation-delay:120ms]">
            <div className="absolute -right-16 -top-16 size-48 rounded-full bg-purple/30 blur-3xl" aria-hidden />
            <div className="absolute -bottom-16 -left-10 size-40 rounded-full bg-cyan/20 blur-3xl" aria-hidden />
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-subtle">How a conversation looks</p>
            <div className="relative space-y-3 text-sm">
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-purple px-3.5 py-2.5 text-white">
                I&apos;m in Whitefield. Should I leave now for Indiranagar or wait?
              </div>
              <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-surface-strong px-3.5 py-3">
                <p className="mb-2 flex items-center gap-2 text-xs text-subtle">
                  <Car className="size-3.5 text-cyan" /> Checked travel times for 3 departure slots
                </p>
                <p>
                  I compare <strong>leave now</strong>, <strong>+30</strong> and <strong>+60 min</strong> and only tell you to wait if it actually gets you there
                  sooner on the road. Every number says where it came from:
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <ProvenanceBadge value="live" />
                  <ProvenanceBadge value="historical" />
                  <ProvenanceBadge value="estimated" />
                </div>
              </div>
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-purple px-3.5 py-2.5 text-white">And what should I try at Toit if I like light beer?</div>
              <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-surface-strong px-3.5 py-3">
                <p>Picks come only from the menu we have on record, filtered by taste: light, crisp, fruity, hoppy… (21+ only, as per Karnataka law.)</p>
              </div>
            </div>
          </Card>
        </section>

        {/* Pillars */}
        <section className="mx-auto max-w-6xl px-5 pb-16">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((p, i) => (
              <Card key={p.q} hover className="animate-rise p-5" style={{ animationDelay: `${150 + i * 70}ms` }}>
                <div className="mb-3 grid size-10 place-items-center rounded-xl bg-purple-soft">
                  <p.icon className="size-5 text-purple" />
                </div>
                <h3 className="font-display font-semibold">{p.q}</h3>
                <p className="mt-1 text-sm text-muted">{p.a}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Neighbourhoods */}
        <section className="mx-auto max-w-6xl px-5 pb-16">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Every neighbourhood has a personality</h2>
            <Link href="/neighbourhoods" className="hidden text-sm text-cyan hover:underline sm:block">
              See all
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {NEIGHBOURHOODS.map((n) => (
              <Link key={n.slug} href={`/neighbourhoods/${n.slug}`} className="glass glass-hover focus-ring rounded-full px-4 py-2 text-sm">
                <span className="font-medium">{n.name}</span> <span className="text-subtle">{n.nameKn}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Trust */}
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <Card className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <div className="mb-3 grid size-11 place-items-center rounded-xl bg-cyan-soft">
                <ShieldCheck className="size-5 text-cyan" />
              </div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">Honest by design</h2>
              <p className="mt-2 text-muted">
                A friend doesn&apos;t make things up. Snehita never invents live traffic, events, crowds or menus. Everything carries a label so you know how much to trust it.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["live", "Fetched from a live provider moments ago."],
                  ["verified", "Checked by our team against an official source."],
                  ["community", "Shared by locals, awaiting verification."],
                  ["estimated", "A rough estimate when live data isn't available."],
                  ["historical", "Predicted from past patterns."],
                  ["demo", "Development data that hasn't been verified."],
                ] as const
              ).map(([v, t]) => (
                <li key={v} className="flex items-start gap-3 rounded-xl border border-line p-3">
                  <ProvenanceBadge value={v} />
                  <span className="text-sm text-muted">{t}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-24 text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight">
            Ready to see Bengaluru <span className="text-gradient">like a local?</span>
          </h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/home" className="px-6 py-3 text-base">
              Open {BRAND.name}
            </ButtonLink>
            <ButtonLink href="/traffic" variant="outline" className="px-6 py-3 text-base">
              <Car className="size-4" /> Check a commute
            </ButtonLink>
            <ButtonLink href="/neighbourhoods" variant="ghost" className="px-6 py-3 text-base">
              <MapPinned className="size-4" /> Browse areas
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-xs text-subtle">
        <p>
          © {new Date().getFullYear()} {BRAND.name} · {BRAND.nameKn} · Made for Bengaluru
        </p>
        <p className="mt-1">
          Map tiles © OpenStreetMap contributors · Weather by Open-Meteo.com · <Link href="/setup" className="hover:text-fg">Integrations</Link>
        </p>
      </footer>
    </div>
  );
}
