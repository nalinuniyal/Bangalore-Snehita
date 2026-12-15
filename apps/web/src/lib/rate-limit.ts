import { NextResponse } from "next/server";

/**
 * Fixed-window, per-key rate limiter (in-memory). Protects paid APIs
 * (AI providers, Google Routes) from abuse. Replace the Map with Upstash Redis
 * for multi-instance deployments; the call sites stay the same.
 */
const windows = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const w = windows.get(key);
  if (!w || w.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
  }
  w.count += 1;
  return { ok: w.count <= limit, remaining: Math.max(0, limit - w.count), resetAt: w.resetAt };
}

export function clientKey(req: Request, scope: string) {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `${scope}:${fwd || req.headers.get("x-real-ip") || "local"}`;
}

export function tooMany(resetAt: number) {
  return NextResponse.json(
    { error: "Too many requests. Please slow down a little." },
    { status: 429, headers: { "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)) } },
  );
}
