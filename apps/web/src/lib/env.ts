import "server-only";

/**
 * Central place for reading configuration. Secrets are only read on the
 * server; nothing here is ever sent to the browser except the booleans
 * returned by integrationStatus().
 */
const read = (k: string) => {
  const v = process.env[k];
  return v && v.trim() !== "" ? v.trim() : undefined;
};

export const env = {
  supabaseUrl: read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: read("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: read("SUPABASE_SERVICE_ROLE_KEY"),
  // ── Snehita AI provider ──────────────────────────────────────────
  // AI_PROVIDER: auto | xai | gemini | groq | anthropic | offline
  aiProvider: (read("AI_PROVIDER") ?? "auto") as "auto" | "xai" | "gemini" | "groq" | "anthropic" | "offline",
  aiModel: read("AI_MODEL"),
  aiReasoningEffort: read("AI_REASONING_EFFORT") as "low" | "medium" | "high" | undefined,
  xaiApiKey: read("XAI_API_KEY"),
  xaiBaseUrl: read("XAI_BASE_URL") ?? "https://api.x.ai/v1",
  // One Google Cloud key can serve both Gemini and Routes if both APIs are enabled on it.
  geminiApiKey: read("GEMINI_API_KEY") ?? read("GOOGLE_API_KEY"),
  groqApiKey: read("GROQ_API_KEY"),
  anthropicApiKey: read("ANTHROPIC_API_KEY"),
  anthropicModel: read("ANTHROPIC_MODEL") ?? "claude-opus-5-5",
  anthropicEffort: (read("ANTHROPIC_EFFORT") ?? "low") as "low" | "medium" | "high",
  googleMapsServerKey: read("GOOGLE_MAPS_SERVER_API_KEY") ?? read("GOOGLE_API_KEY"),
  googleMapsBrowserKey: read("NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY"),
  weatherProvider: (read("WEATHER_PROVIDER") ?? "open-meteo") as "open-meteo" | "none",
  posthogKey: read("NEXT_PUBLIC_POSTHOG_KEY"),
  posthogHost: read("NEXT_PUBLIC_POSTHOG_HOST") ?? "https://us.i.posthog.com",
  allowDemoAdmin: read("ALLOW_DEMO_ADMIN") === "true" || process.env.NODE_ENV !== "production",
  siteUrl: read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000",
};

export const isSupabaseConfigured = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);

export interface IntegrationStatus {
  key: string;
  name: string;
  configured: boolean;
  required: boolean;
  envVars: string[];
  purpose: string;
  fallback: string;
  docsUrl: string;
}

export function integrationStatus(): IntegrationStatus[] {
  return [
    {
      key: "supabase",
      name: "Supabase (database + auth)",
      configured: isSupabaseConfigured(),
      required: true,
      envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
      purpose: "Accounts, saved places, admin content, verification workflow, audit logs.",
      fallback: "Demo mode: read-only demo data, local-only saved places, demo admin with in-memory edits.",
      docsUrl: "https://supabase.com/docs/guides/getting-started",
    },
    {
      key: "ai",
      name: `Snehita AI (${aiProviderLabel()})`,
      configured: activeAiProvider() !== "offline",
      required: true,
      envVars: ["AI_PROVIDER (auto | xai | gemini | groq | anthropic)", "XAI_API_KEY or GEMINI_API_KEY / GOOGLE_API_KEY or GROQ_API_KEY or ANTHROPIC_API_KEY", "AI_MODEL (optional)"],
      purpose: "Conversational assistant with tool calling over places, menus, traffic and weather.",
      fallback: "Offline engine: rule-based intent parsing over the same tools, clearly labelled.",
      docsUrl: "https://docs.x.ai/developers",
    },
    {
      key: "google-routes",
      name: "Google Routes API (traffic)",
      configured: Boolean(env.googleMapsServerKey),
      required: false,
      envVars: ["GOOGLE_MAPS_SERVER_API_KEY (or GOOGLE_API_KEY)"],
      purpose: "Traffic-aware travel times for now, +30 and +60 minutes, plus alternative routes.",
      fallback: "Heuristic estimate from distance and typical peak hours, labelled 'Estimate - not live'.",
      docsUrl: "https://developers.google.com/maps/documentation/routes",
    },
    {
      key: "google-maps-js",
      name: "Google Maps JavaScript API (maps)",
      configured: Boolean(env.googleMapsBrowserKey),
      required: false,
      envVars: ["NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY (HTTP-referrer restricted)"],
      purpose: "Interactive Google maps and directions links.",
      fallback: "OpenStreetMap tiles via Leaflet, with attribution.",
      docsUrl: "https://developers.google.com/maps/documentation/javascript",
    },
    {
      key: "weather",
      name: "Weather (Open-Meteo)",
      configured: env.weatherProvider === "open-meteo",
      required: false,
      envVars: ["WEATHER_PROVIDER=open-meteo|none"],
      purpose: "Current conditions for the dashboard and rain-aware suggestions. No key needed (CC BY 4.0, attribution shown).",
      fallback: "Weather shown as unavailable.",
      docsUrl: "https://open-meteo.com/en/docs",
    },
    {
      key: "posthog",
      name: "PostHog (analytics)",
      configured: Boolean(env.posthogKey),
      required: false,
      envVars: ["NEXT_PUBLIC_POSTHOG_KEY", "NEXT_PUBLIC_POSTHOG_HOST"],
      purpose: "Product analytics (pageviews, searches, AI usage). Respects Do-Not-Track.",
      fallback: "No analytics collected.",
      docsUrl: "https://posthog.com/docs/libraries/next-js",
    },
  ];
}

export type AiProviderId = "xai" | "gemini" | "groq" | "anthropic" | "offline";

const AI_KEYS: Record<Exclude<AiProviderId, "offline">, () => string | undefined> = {
  xai: () => env.xaiApiKey,
  gemini: () => env.geminiApiKey,
  groq: () => env.groqApiKey,
  anthropic: () => env.anthropicApiKey,
};

/** Which AI provider handles chat. "auto" picks the first one with a key: xAI, Gemini, Groq, Claude. */
export function activeAiProvider(): AiProviderId {
  if (env.aiProvider === "offline") return "offline";
  if (env.aiProvider !== "auto") return AI_KEYS[env.aiProvider]?.() ? env.aiProvider : "offline";
  for (const id of ["xai", "gemini", "groq", "anthropic"] as const) if (AI_KEYS[id]()) return id;
  return "offline";
}

export function aiProviderLabel(id: AiProviderId = activeAiProvider()) {
  return { xai: "xAI Grok", gemini: "Google Gemini", groq: "Groq", anthropic: "Claude", offline: "offline mode" }[id];
}
