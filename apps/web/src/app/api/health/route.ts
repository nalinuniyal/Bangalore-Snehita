import { NextResponse } from "next/server";
import { integrationStatus } from "@/lib/env";
import { getRepository } from "@/lib/data";

/** Public health check: reports configured integrations (booleans only, no secrets). */
export async function GET() {
  const started = Date.now();
  let db: { ok: boolean; mode: string; ms?: number; error?: string };
  try {
    const repo = await getRepository();
    await repo.listNeighbourhoods();
    db = { ok: true, mode: repo.mode, ms: Date.now() - started };
  } catch (e) {
    db = { ok: false, mode: "supabase", error: e instanceof Error ? e.message.slice(0, 120) : "error" };
  }
  return NextResponse.json({
    status: db.ok ? "ok" : "degraded",
    db,
    integrations: integrationStatus().map((i) => ({ key: i.key, configured: i.configured })),
    time: new Date().toISOString(),
  });
}
