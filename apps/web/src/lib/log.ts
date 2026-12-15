type Level = "debug" | "info" | "warn" | "error";

/** Structured JSON logs - easy to ship to Vercel/Datadog/Logflare. Never log secrets or user messages in full. */
export function log(level: Level, event: string, data: Record<string, unknown> = {}) {
  if (level === "debug" && process.env.NODE_ENV === "production") return;
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...data });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
