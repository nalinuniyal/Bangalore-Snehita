# Production deployment – Bangalore Snehita

The order below matters: the database comes first, then keys, then the web app, then hardening. Budget about half a day for a first launch.

## 0. Before you start

You need accounts on GitHub, Supabase, Vercel, xAI (for Grok) or Google AI Studio (for Gemini), Google Cloud and optionally PostHog and Upstash. Have a domain ready, for example `snehita.in`.

Locally: Node 20.9+, npm 10+, the Supabase CLI (`npm i -g supabase` or `brew install supabase/tap/supabase`) and `psql`.

## 1. Supabase (database + auth)

1. **Create the project.** In supabase.com, choose New project. Pick the **Mumbai (ap-south-1)** region for the lowest latency from Bengaluru. Save the database password somewhere safe.
2. **Apply the schema.**
   ```bash
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push                 # runs supabase/migrations/* in order
   ```
   Or paste `20261215000001_init.sql` then `20261215000002_rls.sql` into the SQL editor.
3. **Seed the starter catalogue.** The 27 seed places are marked as demo and "in review". Load them only if you want them as a starting point for verification:
   ```bash
   psql "<connection string from Project Settings → Database>" -f supabase/seed.sql
   ```
4. **Auth settings** (Authentication → URL Configuration):
   - Site URL: `https://<your-domain>`
   - Redirect URLs: `https://<your-domain>/auth/callback`, and `https://*-<your-vercel-team>.vercel.app/auth/callback` for preview deploys.
5. **Email.** Supabase's built-in mailer is heavily rate limited and is not meant for production. Under Authentication → SMTP, connect a provider (Resend, Postmark, Amazon SES…), and brand the confirmation and magic-link templates as Bangalore Snehita.
6. **Turn on** "Confirm email" and leaked-password protection, and set a minimum password length of 8 or more.
7. **Create your admin.** Sign up on the live site once, then in the SQL editor:
   ```sql
   insert into admin_users (user_id, role)
   select id, 'super_admin' from auth.users where email = '<your email>';
   ```
8. **Backups.** On the Pro plan, enable Point-in-Time Recovery. At minimum, confirm daily backups are on.
9. **Copy the keys** from Project Settings → API: the Project URL, the `anon` key and the `service_role` key. The service role key bypasses RLS. Only ever put it in server env vars.

## 2. AI provider (Grok or Gemini)

Pick one. The app uses whichever key it finds (`AI_PROVIDER=auto`), or you can force one with `AI_PROVIDER=xai` or `AI_PROVIDER=gemini`.

**Option A: xAI Grok**
1. Sign in at console.x.ai, add credits, and create an API key.
2. Set a spending limit in the console.
3. Env: `XAI_API_KEY`. The default model is `grok-4.7`; change it with `AI_MODEL`.

**Option B: Google Gemini**
1. Create a key at aistudio.google.com/apikey. Or, in Google Cloud, enable the **Generative Language API** on the same key you use for Routes (step 3).
2. Use a billed project for production. Free-tier quotas are low, and Google may use free-tier prompts to improve its products.
3. Env: `GEMINI_API_KEY`, or the shared `GOOGLE_API_KEY`. The default model is `gemini-4-hydrogen`; change it with `AI_MODEL`.

Groq (`GROQ_API_KEY`) and Claude (`ANTHROPIC_API_KEY`) are also supported if you switch later. The app's rate limit is 20 AI requests per minute per IP, but a spend cap in the provider console is the real safety net. If the provider fails or the key is wrong, chat falls back to the offline engine and says so.

## 3. Google Cloud (traffic and maps)

1. Create a project and **enable billing**. Enable the **Routes API**. Enable Maps JavaScript API only if you plan to switch maps from OpenStreetMap.
2. Create the **server key** (`GOOGLE_MAPS_SERVER_API_KEY`, or `GOOGLE_API_KEY` if you want one key for both Routes and Gemini):
   - API restriction: Routes API only. Add Generative Language API too if this key also serves Gemini.
   - Application restriction: none, because Vercel has no fixed egress IPs. Rely on the API restriction plus quotas.
3. Optional **browser key** (`NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY`): restrict it to HTTP referrers `https://<your-domain>/*` and the Maps JavaScript API.
4. In APIs & Services → Quotas, cap Routes API requests per day, and add a **billing budget alert**. Each traffic comparison makes 4 Routes calls, cached for 3 minutes.

## 4. Shared rate limiting (required before public launch)

Vercel runs many instances that don't share memory, so the in-memory limiter in `apps/web/src/lib/rate-limit.ts` only limits per instance.

1. Create an Upstash Redis database (region: Mumbai) through the Vercel Marketplace integration.
2. Replace the `Map` in `rate-limit.ts` with `@upstash/ratelimit` (fixed window, same limits). Do the same for `cache.ts` if you want caches shared across instances. The call sites don't change.

This is a small code change that is not done yet. Ask Claude to do it when you're ready.

## 5. Vercel (hosting)

1. In Vercel, choose **Add New → Project** and import the GitHub repo.
2. In **Settings → Build and Deployment**, use exactly these settings:
   - **Root Directory:** leave it empty (the repo root) or set `apps/web`. Both work: `vercel.json` at the root and `apps/web/vercel.json` each force the Next.js preset and point Vercel at the right build output. Without them, a project imported from the repo root is saved as "Other", which fails with `No Output Directory named "public" found`.
   - **Framework Preset:** Next.js.
   - **Build Command, Output Directory and Install Command:** all overrides turned **off** (leave them empty).
   - **Include files outside the root directory in the Build Step:** on (the default). The app needs `packages/shared`.
3. **Region:** under Settings → Functions, choose **Mumbai (bom1)** so the server is next to Supabase.
4. **Environment variables** (Production, and Preview with separate keys if you can):

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://<your-domain>` |
   | `NEXT_PUBLIC_SUPABASE_URL` | from step 1 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 1, **server only** |
   | `AI_PROVIDER` | `auto` (or `xai` / `gemini`) |
   | `XAI_API_KEY` | from step 2, option A |
   | `GEMINI_API_KEY` | from step 2, option B (or use `GOOGLE_API_KEY`) |
   | `GOOGLE_API_KEY` | optional: one Google key for Gemini and Routes |
   | `AI_MODEL` | optional model override |
   | `GOOGLE_MAPS_SERVER_API_KEY` | from step 3 (skip if you set `GOOGLE_API_KEY`) |
   | `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | optional |
   | `WEATHER_PROVIDER` | `open-meteo` |
   | `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | optional |
   | `ALLOW_DEMO_ADMIN` | **leave unset** |

5. Deploy, then add your domain under Settings → Domains and update DNS as Vercel instructs. HTTPS is automatic.
6. Turn on **Deployment Protection** for Preview deployments so unfinished work isn't public.

## 6. Check the live site

1. `https://<your-domain>/api/health` should show Supabase, Snehita AI (Grok or Gemini) and Google Routes as configured.
2. `/setup` should show every integration as connected.
3. Sign up with a real email, confirm, sign in, save a place, and delete your data from `/profile`.
4. Ask Snehita AI a food question and a traffic question. Under each answer, the small line should say "Grok" or "Gemini", not "offline mode". The traffic answer should say "live" for "now".
5. Open `/admin` as your super admin, edit a place, and confirm the change appears in the audit log.
6. Make sure a signed-out browser gets redirected from `/admin` and `/profile`.

## 7. Content before launch

The seed places have no verified prices, hours or ratings. Before you market the app:

1. Work through `/admin/verification`: confirm details with each business or another permitted source, record the source, then mark the place Verified and Published.
2. Add places only from permitted sources: business owners, licensed data providers, or your own team's visits. Don't scrape Google, Zomato, Swiggy or similar.
3. Add photos only when you have the rights to them.

## 8. Legal and policy (India)

- Publish a **Privacy Policy** and **Terms** that cover what you collect (account, preferences, saved places, approximate location, analytics), why, and how users delete it. This is needed for India's Digital Personal Data Protection Act, 2023 and for app-store listings later.
- Name a grievance contact in the policy.
- Keep the **21+ gate** for alcohol content and the responsible-drinking notes. Don't add alcohol delivery or sales.
- Keep the OpenStreetMap, Open-Meteo and Google attributions visible.
- OpenStreetMap's public tile server is for light use only. As traffic grows, move to a paid tile provider (MapTiler, Stadia, Mapbox) or Google Maps.

## 9. Monitoring and operations

- **Logs:** the app writes structured JSON logs, which you can view under Vercel → Logs. Consider a log drain (Axiom, Better Stack) for retention.
- **Errors:** add Sentry (`@sentry/nextjs`) if you want alerts. It isn't included yet.
- **Uptime:** point an uptime checker at `/api/health`.
- **Spend:** set alerts in Anthropic, Google Cloud, Supabase and Vercel.
- **Data freshness:** review `/admin` weekly for places "not verified in 90 days".

## 10. Releasing changes

- Work on branches. Every pull request gets a Vercel preview URL.
- Before merging, run `npm run typecheck && npm test && npm run build`.
- Database changes go in a new file under `supabase/migrations/` and are applied with `supabase db push` **before** merging code that depends on them.
- Rollback: in Vercel → Deployments, "Promote to Production" on the previous deployment. Database migrations should be additive so that rollback stays safe.
