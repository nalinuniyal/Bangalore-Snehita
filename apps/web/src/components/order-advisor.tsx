"use client";
import { useMemo, useState } from "react";
import { BEER_PROFILES, whatToOrder, type Audience, type BeerProfile, type Business, type DietPreference } from "@snehita/shared";
import { Badge, Chip, EmptyState } from "./ui/primitives";

const AUDIENCES: { v: Audience; label: string }[] = [
  { v: "first_timer", label: "First time here" },
  { v: "budget", label: "On a budget" },
  { v: "group", label: "With a group" },
  { v: "date", label: "On a date" },
  { v: "spice_lover", label: "Love spice" },
  { v: "comfort", label: "Comfort food" },
];

/** "WHAT SHOULD I ORDER?" - interactive, grounded only in the stored menu. */
export function OrderAdvisor({ business }: { business: Business }) {
  const [diet, setDiet] = useState<DietPreference>("no_preference");
  const [audience, setAudience] = useState<Audience | undefined>("first_timer");
  const [beer, setBeer] = useState<BeerProfile[]>([]);
  const [adult, setAdult] = useState(false);
  const hasAlcohol = business.menu.some((m) => m.isAlcoholic);
  const picks = useMemo(() => whatToOrder(business, { diet, audience, beerProfiles: beer, includeAlcohol: adult }), [business, diet, audience, beer, adult]);

  if (!business.menu.length) {
    return <EmptyState icon="📜" title="No menu on record yet" body="We only recommend dishes we can see on a real menu, and we don't have this one yet. Check the official menu, or report it so our team can add it." />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" aria-label="Diet">
        {(
          [
            ["no_preference", "Anything"],
            ["veg", "🥬 Veg"],
            ["non_veg", "🍗 Non-veg"],
          ] as const
        ).map(([v, l]) => (
          <Chip key={v} active={diet === v} onClick={() => setDiet(v)}>
            {l}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Occasion">
        {AUDIENCES.map((a) => (
          <Chip key={a.v} active={audience === a.v} onClick={() => setAudience(audience === a.v ? undefined : a.v)}>
            {a.label}
          </Chip>
        ))}
      </div>
      {hasAlcohol && (
        <div className="rounded-xl border border-line p-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="size-4 accent-[var(--purple)]" />
            I&apos;m 21 or older, show drinks <span className="text-subtle">(legal drinking age in Karnataka)</span>
          </label>
          {adult && (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Beer style">
              {BEER_PROFILES.map((b) => (
                <Chip key={b.slug} title={b.hint} active={beer.includes(b.slug)} onClick={() => setBeer((cur) => (cur.includes(b.slug) ? cur.filter((x) => x !== b.slug) : [...cur, b.slug]))}>
                  {b.label}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}
      {picks.length === 0 ? (
        <p className="text-sm text-muted">Nothing on our record matches those choices. Try loosening a filter.</p>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-2">
          {picks.slice(0, 6).map((p, i) => (
            <li key={p.item.id} className="glass flex gap-3 rounded-xl p-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-purple-soft font-display text-sm font-semibold text-purple">{i + 1}</span>
              <div className="min-w-0">
                <p className="font-medium">
                  {p.item.name} <span className="text-xs text-subtle">· {p.item.section}</span>
                </p>
                {p.item.description && <p className="text-sm text-muted">{p.item.description}</p>}
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {p.reasons.map((r) => (
                    <Badge key={r} tone={/verified/.test(r) ? "warning" : "cyan"}>
                      {r}
                    </Badge>
                  ))}
                  {p.item.price !== null ? <Badge>₹{p.item.price}</Badge> : <Badge title="Price not verified">Price unverified</Badge>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {adult && hasAlcohol && <p className="text-xs text-subtle">Please drink responsibly, and take a cab or the metro home rather than driving.</p>}
    </div>
  );
}
