# BANGALORE SNEHITA (ಬೆಂಗಳೂರು ಸ್ನೇಹಿತ)

**Your City. Your Friend. Your Insider.** An AI Bengaluru city companion: where to go, what to order, when to leave, and how to beat the traffic.

This repository holds **Phase 1, the working web MVP**, with an architecture ready for Phase 2 (intelligence), Phase 3 (community) and Phase 4 (Expo mobile app).

> **Honesty rule.** Snehita never invents live information. Every fact carries a provenance label: `live`, `verified`, `community`, `estimated`, `historical`, `demo` or `unavailable`. The bundled catalogue is **demo data**: real, well-known places described from public knowledge, with no prices, ratings or opening hours until a verifier confirms them.

---

## What's in Phase 1

| Area | Route | Notes |
|---|---|---|
| Landing page | `/` | Brand, value props, quick-start prompts |
| Registration and login | `/login` | Supabase email/password + magic link; demo sign-in when Supabase is not configured |
| Home dashboard | `/home` | Greeting by IST day-part, weather, quick traffic check, nearby rail, search |
| Neighbourhood discovery | `/neighbourhoods`, `/neighbourhoods/[slug]` | 18 areas with Kannada names, maps, places per area |
| Business discovery | `/explore` | Search with synonyms, category/area/budget/veg/open-now filters, list + map |
| Business detail | `/place/[slug]` | Why visit, what to order advisor, insider tips, plan your visit, map, nearby, sources, report outdated info |
| Snehita AI | `/ai` | xAI Grok, Google Gemini, Groq or Claude with tool calling over our verified data; offline engine fallback |
| Traffic-aware journeys | `/traffic` | Now vs +30 vs +60 min, alternatives, leave-now/wait advice |
| Food & drink | `/food` | Dish-first discovery; alcohol only after a 21+ confirmation |
| My plans | `/plans` | Saved places (Supabase or local storage) |
| Profile | `/profile` | Preferences, 21+ opt-in, delete my data |
| Admin dashboard | `/admin/*` | Businesses CRUD, verification queue, reports, neighbourhoods, users/roles, audit log, API health |
| Setup screen | `/setup` | Shows which integrations are connected and which env vars to set |

Every button, filter and form works. Things that depend on an external integration fall back to a labelled mode and say so in the UI and on `/setup`.

## Quick start (no keys needed)

Requirements: Node 20.9+ and npm 10+.

```bash
npm install
npm run dev            # http://localhost:3000
```

With no environment variables the app runs in **demo mode**:

- Data comes from an in-memory repository seeded from `packages/shared/src/demo-data.ts`.
- "Continue in demo mode" on `/login` signs you in. In development you get the admin role so you can try the admin panel. Admin edits reset on restart.
- Snehita AI uses the offline rule-based engine and tells you so.
- Traffic uses a heuristic and is labelled **estimated**.
- Weather uses Open-Meteo (no key) and maps use OpenStreetMap tiles, with attribution.

## Configuration

**Using Grok and a Google key (no Claude needed):** set `XAI_API_KEY` for chat and `GOOGLE_API_KEY` for traffic. Or use Gemini for chat instead of Grok: enable both the Generative Language API and the Routes API on that one Google key, and leave `XAI_API_KEY` empty.

Copy `.env.example` to `apps/web/.env.local` and fill in what you have. Each variable is documented in that file. Summary:

| Integration | Variables | Without it |
|---|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | In-memory demo repository and demo sign-in |
| Snehita AI | `AI_PROVIDER` (auto), plus one of `XAI_API_KEY`, `GEMINI_API_KEY` / `GOOGLE_API_KEY`, `GROQ_API_KEY`, `ANTHROPIC_API_KEY`; optional `AI_MODEL` | Offline rule-based answers, labelled |
| Google Routes | `GOOGLE_MAPS_SERVER_API_KEY` (or the shared `GOOGLE_API_KEY`) | Heuristic "estimated" journeys |
| Google Maps JS | `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` (referrer-restricted) | Leaflet + OpenStreetMap |
| Weather | `WEATHER_PROVIDER=open-meteo` | Card shows "Unavailable" if the API can't be reached |
| PostHog | `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | No analytics |
| Demo admin | `ALLOW_DEMO_ADMIN` | On in dev, off in production |

Server keys are read only in server code (`apps/web/src/lib/env.ts`, imported with `server-only`). Nothing secret is prefixed `NEXT_PUBLIC_`.

## Supabase setup

1. Create a Supabase project (PostGIS is available on all plans).
2. Run the migrations in order, then the seed, either with the Supabase CLI:
   ```bash
   supabase link --project-ref <ref>
   supabase db push           # applies supabase/migrations/*
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```
   or by pasting each file into the SQL editor.
3. In Auth settings, set the Site URL and add `<site>/auth/callback` as a redirect URL.
4. Make yourself an admin:
   ```sql
   insert into admin_users (user_id, role) values ('<your auth user id>', 'super_admin');
   ```
5. Regenerate the seed after editing the shared demo data: `npm run db:seed:generate`.

Roles: `viewer` < `contributor` < `verifier` < `editor` < `admin` < `super_admin`. RLS lets the public read only published or demo rows; personal data (profiles, preferences, saved places, itineraries, notifications) is owner-only; staff writes are checked with `is_staff(min_role)`; changes to businesses, menu items, events and neighbourhoods are written to `audit_logs` by trigger.

## Development

```bash
npm run dev          # Next.js dev server (Turbopack)
npm run typecheck    # tsc for shared + web
npm test             # vitest (shared domain logic)
npm run build        # production build
```

Project layout:

```
apps/web/               Next.js 16 app (App Router, React 19, Tailwind v4)
  src/app/              routes: public, (app) shell, admin, api
  src/components/       UI primitives and feature components
  src/lib/
    data/               Repository interface + Supabase and demo implementations
    providers/          traffic (Google Routes / heuristic), weather (Open-Meteo)
    ai/                 provider switch, OpenAI-compatible loop (Grok/Gemini/Groq),
                        Claude loop, tools, prompt, offline engine
    supabase/           SSR + browser clients
    rate-limit.ts, cache.ts, log.ts, env.ts, auth.ts
  src/proxy.ts          session refresh + route protection (Next 16 "proxy")
packages/shared/        Platform-neutral domain code, reused by the future Expo app
  src/                  types, constants, demo data, search, recommendations,
                        traffic logic, intent parsing, zod schemas
supabase/               migrations (schema, RLS) and seed.sql
scripts/                seed generator
docs/ARCHITECTURE.md    design decisions and trade-offs
```

## Deployment (Vercel + Supabase)

The full step-by-step production guide is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Short version:

1. Push the repo to GitHub and import it in Vercel.
2. Set **Root Directory** to `apps/web` and Framework Preset to Next.js, with no Output Directory override. `apps/web/vercel.json` forces the Next.js preset. Vercel detects the npm workspace and installs from the root.
3. Add the environment variables from `.env.example` (Production and Preview). Leave `ALLOW_DEMO_ADMIN` unset in production.
4. Set `NEXT_PUBLIC_SITE_URL` to the production URL and add the matching Supabase redirect URL.
5. Restrict the Google browser key to your domains, and the server key to the Routes API.
6. Before launch, replace the in-memory rate limiter and cache with a shared store (for example Upstash Redis) because serverless instances do not share memory. See `docs/ARCHITECTURE.md`.

Health check: `GET /api/health` reports which integrations are live.

## Content, licensing and safety

- **No scraping.** Business data must come from owners, licensed APIs, or staff verification. Each record lists its sources; ratings need a source.
- **Images**: generated card art only until a licensed image source is connected.
- **Maps and weather** show OpenStreetMap and Open-Meteo attribution as their licences require.
- **Alcohol**: shown only after the user confirms they are 21+ (Karnataka's legal drinking age), never promoted to minors, with responsible-drinking notes. No delivery or purchase facilitation.
- **Privacy**: location stays on the device unless the user shares it; no exact location is ever published; users can delete their data from `/profile`.
- **Events**: no verified events source is connected yet, so Snehita says so rather than guessing.

## Roadmap

- **Phase 2 – Intelligence**: live events feed, crowd signals, personalised ranking, PostGIS-backed search, scheduled traffic snapshots for historical patterns, push alerts.
- **Phase 3 – Community**: reviews, tips and posts with moderation (tables and RLS already exist), contributor reputation.
- **Phase 4 – Mobile**: Expo app reusing `@snehita/shared` and the same API routes, Expo Notifications.
