import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Business, ChatContext, ChatResponse, ChatTurn, JourneyComparison, ToolTrace } from "@snehita/shared";
import { env } from "../env";
import { log } from "../log";
import type { Repository } from "../data";
import { CLAUDE_TOOLS, runTool } from "./tools";
import { SYSTEM_PROMPT, contextBlock } from "./prompt";

const MAX_TOOL_ROUNDS = 6;

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 2, timeout: 60_000 });
  return client;
}

/**
 * Manual agentic loop (we host it so every tool call is validated, logged and
 * surfaced to the UI with provenance). Uses the beta endpoint for server-side
 * refusal fallbacks.
 */
export async function runClaudeChat(repo: Repository, turns: ChatTurn[], ctx: ChatContext, nowIst: string): Promise<ChatResponse> {
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = turns.map((t) => ({ role: t.role, content: t.content }));
  const traces: ToolTrace[] = [];
  const placeMap = new Map<string, Business>();
  let journey: JourneyComparison | undefined;
  const system: Anthropic.Beta.Messages.BetaTextBlockParam[] = [
    { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
    { type: "text", text: contextBlock({ nowIst, neighbourhood: ctx.neighbourhood, budget: ctx.budget, preferences: ctx.preferences as Record<string, unknown> }) },
  ];

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const response = await getClient().beta.messages.create({
      model: env.anthropicModel,
      max_tokens: 16000,
      system,
      tools: CLAUDE_TOOLS as Anthropic.Beta.Messages.BetaTool[],
      messages,
      thinking: { type: "adaptive" },
      output_config: { effort: env.anthropicEffort },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") {
      log("warn", "ai.refusal", { category: response.stop_details?.category ?? null });
      return finish("Sorry, I can't help with that one. Ask me anything about exploring Bengaluru though!");
    }

    const text = response.content
      .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason !== "tool_use") {
      return finish(text || "Hmm, I lost my train of thought. Could you ask that again?");
    }

    const toolUses = response.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use");
    messages.push({ role: "assistant", content: response.content });
    // Run tool calls in parallel and return all results in a single user message.
    const results = await Promise.all(
      toolUses.map(async (tu): Promise<Anthropic.Beta.Messages.BetaToolResultBlockParam> => {
        try {
          const run = await runTool(repo, tu.name, tu.input);
          traces.push({ tool: tu.name, input: tu.input, summary: run.summary, provenance: run.provenance });
          run.places?.forEach((p) => placeMap.set(p.slug, p));
          if (run.journey) journey = run.journey;
          return { type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(run.result) };
        } catch (e) {
          log("warn", "ai.tool_error", { tool: tu.name, error: String(e) });
          traces.push({ tool: tu.name, input: tu.input, summary: `Error: ${String(e).slice(0, 120)}`, provenance: "unavailable" });
          return { type: "tool_result", tool_use_id: tu.id, content: String(e), is_error: true };
        }
      }),
    );
    messages.push({ role: "user", content: results });
  }
  return finish("That took more digging than expected. Could you narrow it down a little (area, budget or time)?");

  function finish(reply: string): ChatResponse {
    // Only surface place cards for places actually mentioned in the reply.
    const mentioned = [...placeMap.values()].filter((p) => reply.toLowerCase().includes(p.name.toLowerCase().split(" (")[0]));
    return {
      reply,
      places: (mentioned.length ? mentioned : []).slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, neighbourhood: p.neighbourhood, categories: p.categories, isDemo: p.isDemo })),
      journey,
      traces,
      engine: "claude",
      model: env.anthropicModel,
    };
  }
}
