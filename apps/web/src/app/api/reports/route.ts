import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";
import { clientKey, rateLimit, tooMany } from "@/lib/rate-limit";

const schema = z.object({
  entityType: z.enum(["business", "tip", "menu_item"]),
  entityId: z.string().min(1).max(100),
  reason: z.enum(["outdated", "incorrect", "closed", "spam", "abusive", "other"]),
  details: z.string().max(1000).optional(),
});

/** "Report outdated information" - anyone can file; moderators triage in /admin/reports. */
export async function POST(req: Request) {
  const rl = rateLimit(clientKey(req, "report"), 10, 60 * 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid report" }, { status: 400 });
  const user = await getSessionUser();
  const repo = await getRepository();
  try {
    await repo.createReport(parsed.data, user?.mode === "supabase" ? user.id : undefined);
  } catch {
    return NextResponse.json({ error: "Couldn't file the report. Please sign in and try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
