import { NextResponse } from "next/server";
import { chatRequestSchema, istNow, type ChatResponse } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { activeAiProvider } from "@/lib/env";
import { log } from "@/lib/log";
import { clientKey, rateLimit, tooMany } from "@/lib/rate-limit";
import { aiErrorStatus, aiFailureNotice, runAiChat } from "@/lib/ai";
import { runOfflineChat } from "@/lib/ai/offline";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const rl = rateLimit(clientKey(req, "ai"), 20, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  const body = await req.json().catch(() => null);
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues.slice(0, 3) }, { status: 400 });
  const { messages, context = {} } = parsed.data;
  if (messages.at(-1)?.role !== "user") return NextResponse.json({ error: "Last message must be from the user" }, { status: 400 });

  const repo = await getRepository();
  const { hour, minutes } = istNow();
  const now = new Date();
  const nowIst = `${now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}, ${String(hour).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  const started = Date.now();

  let result: ChatResponse;
  const provider = activeAiProvider();
  if (provider !== "offline") {
    try {
      result = await runAiChat(repo, messages, context, nowIst);
    } catch (e) {
      log("error", "ai.provider_failed", { provider, status: aiErrorStatus(e), error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
      result = await runOfflineChat(repo, messages, context);
      result.notice = aiFailureNotice(e);
    }
  } else {
    try {
      result = await runOfflineChat(repo, messages, context);
    } catch (e) {
      log("error", "ai.offline_failed", { error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
      return NextResponse.json({ error: "Snehita couldn't answer that right now. Please try rephrasing." }, { status: 500 });
    }
  }
  log("info", "ai.chat", { engine: result.engine, tools: result.traces.map((t) => t.tool), ms: Date.now() - started });
  return NextResponse.json(result);
}
