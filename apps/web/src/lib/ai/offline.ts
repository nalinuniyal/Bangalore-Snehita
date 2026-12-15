import "server-only";
import { NEIGHBOURHOODS, parseIntent, priceLabel, type Business, type ChatContext, type ChatResponse, type ChatTurn, type JourneyComparison, type ToolTrace } from "@snehita/shared";
import type { Repository } from "../data";
import { runTool } from "./tools";

const nbName = (slug?: string) => NEIGHBOURHOODS.find((n) => n.slug === slug)?.name ?? slug;

/**
 * Offline engine used when no AI provider key is set (or the provider is down).
 * Same tools, rule-based understanding, template replies. Always labelled.
 */
export async function runOfflineChat(repo: Repository, turns: ChatTurn[], ctx: ChatContext): Promise<ChatResponse> {
  const userTurns = turns.filter((t) => t.role === "user");
  const last = userTurns.at(-1)?.content ?? "";
  const intent = parseIntent(last);
  // Carry context forward from earlier user turns so people don't repeat themselves.
  for (const t of userTurns.slice(0, -1).reverse()) {
    const prev = parseIntent(t.content);
    intent.neighbourhood ??= prev.neighbourhood;
    intent.budget ??= prev.budget;
    intent.veg ||= prev.veg;
    intent.raining ||= prev.raining;
  }
  const ctxNb = ctx.neighbourhood ? NEIGHBOURHOODS.find((n) => n.slug === ctx.neighbourhood || n.name.toLowerCase() === ctx.neighbourhood!.toLowerCase())?.slug : undefined;
  intent.neighbourhood ??= ctxNb;
  intent.budget ??= ctx.budget;

  const traces: ToolTrace[] = [];
  const places = new Map<string, Business>();
  let journey: JourneyComparison | undefined;
  const call = async (name: string, input: unknown) => {
    const run = await runTool(repo, name, input);
    traces.push({ tool: name, input, summary: run.summary, provenance: run.provenance });
    run.places?.forEach((p) => places.set(p.slug, p));
    if (run.journey) journey = run.journey;
    return run;
  };

  let reply = "";
  if (intent.kind === "traffic") {
    const from = intent.from ?? intent.neighbourhood;
    const to = intent.to;
    if (!from || !to) {
      reply = "Happy to check timings! Tell me where you're starting and where you're headed, like “from Whitefield to Indiranagar”. You can also use the **Traffic** tab for a side-by-side comparison.";
    } else {
      await call("compare_journey", { origin: from, destination: to });
      if (journey) {
        const j = journey;
        const opts = j.options.map((o) => `- **${o.label}**: ${o.durationMins ?? "?"} min${o.distanceKm ? ` · ${o.distanceKm} km` : ""} · ${o.trafficLevel} traffic`).join("\n");
        reply = `**${j.recommendation.headline}.** ${j.recommendation.detail}\n\n${opts}\n\n_${j.provenance === "live" ? "Live traffic via " + j.provider : "Estimate only, not live traffic"} · confidence: ${j.confidence}._`;
      } else reply = "I couldn't place one of those locations in Bengaluru. Try a neighbourhood name like Koramangala or HSR Layout.";
    }
  } else if (intent.kind === "order") {
    const all = await repo.listBusinesses();
    const name = (intent.placeName ?? last).toLowerCase();
    const target = all.find((b) => name.includes(b.name.toLowerCase().split(" ")[0]) || b.name.toLowerCase().includes(name));
    if (!target) {
      reply = "Which place are we talking about? I can only suggest dishes and drinks from menus I actually have on record.";
    } else {
      const wantsBeer = intent.beerProfiles.length > 0 || /beer/i.test(last);
      const adult = /\b21\+?|of age|i'?m an adult/i.test(userTurns.map((t) => t.content).join(" ")) || (ctx.preferences as { is21PlusAndDrinks?: boolean } | undefined)?.is21PlusAndDrinks === true;
      const run = await call("what_to_order", {
        slug: target.slug,
        diet: intent.veg ? "veg" : undefined,
        beer_profiles: intent.beerProfiles.length ? intent.beerProfiles : undefined,
        audience: intent.beerProfiles.includes("light") ? "light_drinker" : "first_timer",
        user_confirmed_21_plus: wantsBeer && adult,
      });
      const r = run.result as { picks: { name: string; description?: string; reasons: string[] }[]; note: string[] };
      if (wantsBeer && !adult) {
        reply = `Quick check before beer talk: are you 21 or older? (That's the legal drinking age in Karnataka.) Reply “I'm 21+” and I'll suggest from **${target.name}**'s tap list.`;
      } else if (!r.picks.length) {
        reply = `I don't have verified menu items for **${target.name}** yet, so I won't guess. Check their official menu, and feel free to report it so we can add it.`;
      } else {
        reply = `At **${target.name}**, I'd go for:\n\n${r.picks.slice(0, 4).map((p) => `- **${p.name}**${p.description ? ` (${p.description.replace(/\.$/, "")})` : ""}: ${p.reasons.filter((x) => !/verified/.test(x)).join(", ") || "popular pick"}`).join("\n")}\n\n_${r.note.join(" ")}_`;
      }
    }
  } else if (intent.kind === "events") {
    await call("get_events", {});
    reply = "I don't have verified event listings connected yet, so I won't make any up. Events discovery is coming soon. Meanwhile, want ideas for places to go this weekend?";
  } else if (intent.kind === "weather") {
    const run = await call("get_weather", { neighbourhood: intent.neighbourhood });
    const w = run.result as { tempC: number | null; condition: string; provider: string };
    reply = w.tempC !== null ? `It's about **${w.tempC}°C** and ${w.condition.toLowerCase()} ${intent.neighbourhood ? `around ${nbName(intent.neighbourhood)}` : "in the city centre"} (live, ${w.provider}).` : "Weather data isn't available right now, sorry!";
  } else {
    const weather = intent.raining ? null : (await call("get_weather", { neighbourhood: intent.neighbourhood })).result as { isRaining: boolean };
    const indoor = intent.raining || weather?.isRaining === true;
    // Price levels are coarse (₹ to ₹₹₹₹), so budgets map leniently and are always described as approximate.
    const maxPrice = intent.budget ? (intent.budget < 200 ? 1 : intent.budget <= 1500 ? 2 : intent.budget <= 3000 ? 3 : 4) : undefined;
    // Strip area names so a city-wide retry isn't silently pinned back to the same area.
    const areaNames = NEIGHBOURHOODS.map((n) => n.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).concat(["hsr", "mg road", "e-?city"]);
    const query = last.replace(new RegExp(`\\b(${areaNames.join("|")})\\b`, "gi"), " ").replace(/\b(i am|i'm|in|near|have|hours?|budget|is|my|it|and|raining|rain|what can i do|suggest|plan)\b/gi, " ");
    const base = { veg_only: intent.veg || undefined, max_price_level: maxPrice, indoor_only: indoor || undefined, limit: 5 };
    // Plans ignore the literal text ("plan my evening") and work from area, category, weather and budget.
    const q = intent.kind === "plan" ? undefined : query;
    // 1) the ask, in the user's area
    let run = await call("search_places", { ...base, query: q, neighbourhood: intent.neighbourhood, category: intent.category });
    let found = (run.result as { count: number }).count;
    let elsewhere = false;
    // 2) the same ask anywhere in the city (we never swap in unrelated places)
    if (!found && q && intent.neighbourhood) {
      run = await call("search_places", { ...base, query: q, category: intent.category });
      found = (run.result as { count: number }).count;
      elsewhere = found > 0 && (run.places ?? []).every((p) => p.neighbourhood !== intent.neighbourhood);
    }
    // 3) generic asks fall back to the area's places (only when the text wasn't a specific dish/place ask)
    if (!found && (intent.kind === "plan" || !q || intent.category)) {
      run = await call("search_places", { ...base, neighbourhood: intent.neighbourhood, category: intent.category });
      found = (run.result as { count: number }).count;
    }
    const list = run.places ?? [];
    if (!list.length) {
      reply = `I don't have a good match for that${intent.neighbourhood ? ` in ${nbName(intent.neighbourhood)}` : ""} in my database yet, and I'd rather not make something up. Try another area or browse **Explore**.`;
    } else {
      const header = elsewhere
        ? `I don't have a match in ${nbName(intent.neighbourhood)} yet. The closest options I know elsewhere in the city:`
        : intent.kind === "plan" ? `Here's a starting plan${intent.neighbourhood ? ` around ${nbName(intent.neighbourhood)}` : ""}${intent.hours ? ` for ~${intent.hours} hours` : ""}${intent.budget ? ` on ₹${intent.budget}` : ""}${indoor ? " (keeping it indoors because of rain)" : ""}:` : `Here's what I'd check out${intent.neighbourhood && list.some((p) => p.neighbourhood === intent.neighbourhood) ? ` in ${nbName(intent.neighbourhood)}` : ""}:`;
      const bullets = list
        .slice(0, intent.kind === "plan" ? 3 : 4)
        .map((p, i) => `${intent.kind === "plan" ? `${i + 1}.` : "-"} **${p.name}** (${nbName(p.neighbourhood)}, ${priceLabel(p.priceLevel)}): ${p.shortDescription}`)
        .join("\n");
      const demo = list.some((p) => p.isDemo) ? "\n\n_Some of these are demo records that haven't been verified yet; check hours before you go._" : "";
      reply = `${header}\n\n${bullets}${demo}`;
    }
  }

  return {
    reply,
    places: [...places.values()].slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, neighbourhood: p.neighbourhood, categories: p.categories, isDemo: p.isDemo })),
    journey,
    traces,
    engine: "offline",
    notice: "Snehita AI is in offline mode (no AI provider key configured), so answers use simple rules over the same data.",
  };
}
