# Architecture and trade-offs

## Shape

```
Browser ──► Next.js (Vercel)
             ├─ Server components ──► Repository ──► Supabase (Postgres + PostGIS, RLS)
             │                                   └─► DemoRepository (in memory)
             ├─ /api/ai/chat ──► AI provider: Grok │ Gemini │ Groq │ Claude (tool calls) ──► tools ──► Repository / Routes / Weather
             │                └─► Offline engine (same tools)
             ├─ /api/traffic ──► Google Routes API │ heuristic estimate
             └─ /api/weather ──► Open-Meteo
Expo app (Phase 4) ──► same API routes + @snehita/shared
```

## Decisions

**npm workspaces monorepo with a shared package.** Domain logic (search, what-to-order, traffic advice, intent parsing, schemas) lives in `packages/shared` with no React or Node dependencies, so the Expo app can import it directly. Trade-off: slightly more setup than a single app; Turborepo/Nx can be added later if builds get slow.

**Repository pattern with two implementations.** `SupabaseRepository` runs as the signed-in user, so RLS is the real security boundary rather than app code. `DemoRepository` lets the whole app work with zero configuration. Trade-off: two implementations to keep in step; the shared `Repository` interface and typecheck keep them aligned.

**Pluggable AI provider, tool loop on the server.** `lib/ai/index.ts` picks the provider from `AI_PROVIDER` (or the first key found). xAI Grok, Google Gemini and Groq share one OpenAI-compatible loop (`openai-compatible.ts`, plain `fetch`, no extra SDK). The assistant turn is echoed back exactly as received, so Gemini's thought signatures survive tool calls. Claude keeps its own loop (`claude.ts`) using the Anthropic SDK. All providers use the same tools, prompt and offline fallback. The model never sees raw database access; it calls six typed tools (search places, place details, what to order, compare journey, weather, events) whose inputs are validated with zod. This grounds answers in our data and lets us enforce the 21+ rule inside the tool, not only in the prompt. On Claude, adaptive thinking with `effort: low` keeps chat responsive and the system prompt is cached; on Gemini `reasoning_effort: low` does the same. If the provider is unavailable the offline engine answers with the same tools and says it is in offline mode. Trade-off: no streaming yet (answers arrive whole); adding SSE is a contained change in `/api/ai/chat`.

**Traffic.** With a key, Google Routes `computeRoutes` is called for now (`TRAFFIC_AWARE_OPTIMAL`, labelled live), +30 and +60 minutes (departure time + `BEST_GUESS`, labelled historical prediction) and alternatives. Without a key a distance/time-of-day heuristic is used and labelled "estimated, low confidence". Waiting is only recommended if it saves at least max(8 min, 25% of the wait). Results are cached three minutes to respect quotas.

**Maps.** Leaflet with OpenStreetMap tiles by default (free, attribution shown). The Google Maps browser key is reserved for a later switch. Trade-off: OSM's public tile server has a fair-use policy; for production traffic use a commercial tile provider or Google Maps.

**Search in memory over the catalogue.** At Phase 1 scale (tens to hundreds of places) ranking in TypeScript with synonyms is fast and identical across web and mobile. The database already has a `tsvector` column, trigram index and the `nearby_businesses` PostGIS RPC for when the catalogue grows past a few thousand rows.

**Rate limiting and caching in memory.** Simple and dependency-free, and correct on a single server. On Vercel each instance has its own memory, so limits are per instance. Swap `lib/rate-limit.ts` and `lib/cache.ts` for Upstash Redis before a public launch; the interfaces are small.

**Verification workflow.** `draft → review → verified → published → needs_refresh / expired`, enforced in shared code (`canTransition`) and logged to `data_verification_logs`. Admin edits also hit `audit_logs` via database triggers, so the trail can't be skipped by app code.

**Provenance everywhere.** Types carry a `provenance` field and the UI renders it with `<Provenance>`. Menu items have `verified` and nullable `price`; a price is never shown unless verified.

## Security checklist

- Secrets only in server modules (`server-only`); browser gets the Supabase anon key only.
- RLS on every public table; service role used only for traffic snapshots.
- Role checks on every admin action (`requireStaff`) plus RLS.
- zod validation on every API body and server action.
- Rate limits on AI, traffic, places and reports.
- Security headers (nosniff, same-origin framing, referrer and permissions policy; a full CSP is a Phase 2 item) in `next.config.ts`.
- Markdown from the AI is rendered with an escaping renderer (no `dangerouslySetInnerHTML` of model output).
