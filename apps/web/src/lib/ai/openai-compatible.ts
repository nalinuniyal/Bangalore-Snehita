import "server-only";
import type { Business, ChatContext, ChatResponse, ChatTurn, JourneyComparison, ToolTrace } from "@snehita/shared";
import { env } from "../env";
import { log } from "../log";
import { fetchWithTimeout } from "../cache";
import type { Repository } from "../data";
import { CLAUDE_TOOLS as TOOL_DEFS, mentionsPlace, runTool } from "./tools";
import { SYSTEM_PROMPT, contextBlock } from "./prompt";

/**
 * One tool-calling loop for every provider that speaks the OpenAI Chat
 * Completions format: xAI Grok, Google Gemini (OpenAI-compatible endpoint)
 * and Groq. Plain fetch, no extra SDK. Keys stay on the server.
 */
export type CompatProvider = "xai" | "gemini" | "groq";

interface ProviderConfig {
  baseUrl: string;
  apiKey: () => string | undefined;
  defaultModel: string;
  /** reasoning_effort to send when AI_REASONING_EFFORT is unset (undefined = don't send). */
  defaultEffort?: "low" | "medium" | "high";
}

export const PROVIDERS: Record<CompatProvider, ProviderConfig> = {
  // https://docs.x.ai/developers/models
  xai: { baseUrl: env.xaiBaseUrl, apiKey: () => env.xaiApiKey, defaultModel: "grok-4.7" },
  // https://ai.google.dev/gemini-api/docs/openai
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKey: () => env.geminiApiKey,
    defaultModel: "gemini-4-hydrogen",
    defaultEffort: "low",
  },
  // https://console.groq.com/docs/openai
  groq: { baseUrl: "https://api.groq.com/openai/v1", apiKey: () => env.groqApiKey, defaultModel: "openai/gpt-oss-120b" },
};

export class AiProviderError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

const MAX_TOOL_ROUNDS = 6;

// OpenAI-format tool list, converted once from our shared JSON-schema definitions.
const OPENAI_TOOLS = TOOL_DEFS.map((t) => ({
  type: "function" as const,
  function: { name: t.name, description: t.description ?? "", parameters: t.input_schema },
}));

interface ToolCall {
  id?: string;
  type?: "function";
  function: { name: string; arguments: string };
  [k: string]: unknown; // provider extras (e.g. Gemini thought signatures) are echoed back untouched
}
interface AssistantMessage {
  role: "assistant";
  content: string | null;
  tool_calls?: ToolCall[];
  [k: string]: unknown;
}
type Message =
  | { role: "system" | "user"; content: string }
  | AssistantMessage
  | { role: "tool"; tool_call_id: string; content: string };

export function modelFor(provider: CompatProvider) {
  return env.aiModel ?? PROVIDERS[provider].defaultModel;
}

export async function runCompatChat(
  provider: CompatProvider,
  repo: Repository,
  turns: ChatTurn[],
  ctx: ChatContext,
  nowIst: string,
): Promise<ChatResponse> {
  const cfg = PROVIDERS[provider];
  const apiKey = cfg.apiKey();
  if (!apiKey) throw new AiProviderError(`No API key for ${provider}`, 401);
  const model = modelFor(provider);
  const effort = env.aiReasoningEffort ?? cfg.defaultEffort;

  const messages: Message[] = [
    {
      role: "system",
      content: `${SYSTEM_PROMPT}\n\n${contextBlock({ nowIst, neighbourhood: ctx.neighbourhood, budget: ctx.budget, preferences: ctx.preferences as Record<string, unknown> })}`,
    },
    ...turns.map((t) => ({ role: t.role, content: t.content }) as Message),
  ];
  const traces: ToolTrace[] = [];
  const placeMap = new Map<string, Business>();
  let journey: JourneyComparison | undefined;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const body: Record<string, unknown> = {
      model,
      messages,
      tools: OPENAI_TOOLS,
      tool_choice: "auto",
      max_completion_tokens: 4000,
    };
    if (effort) body.reasoning_effort = effort;

    const res = await callWithRetry(`${cfg.baseUrl}/chat/completions`, apiKey, body);
    const choice = res.choices?.[0];
    const msg = choice?.message as AssistantMessage | undefined;
    if (!msg) throw new AiProviderError("Empty response from provider");

    const calls = msg.tool_calls ?? [];
    if (!calls.length) {
      if (choice?.finish_reason === "content_filter") {
        return finish("Sorry, I can't help with that one. Ask me anything about exploring Bengaluru though!");
      }
      const text = typeof msg.content === "string" ? msg.content.trim() : "";
      return finish(text || "Hmm, I lost my train of thought. Could you ask that again?");
    }

    // Echo the assistant turn back exactly as received (keeps provider-specific fields).
    calls.forEach((c, i) => (c.id ??= `call_${round}_${i}`));
    messages.push({ ...msg, role: "assistant", content: msg.content ?? null });

    const results = await Promise.all(
      calls.map(async (c) => {
        let input: unknown = {};
        try {
          input = c.function.arguments ? JSON.parse(c.function.arguments) : {};
        } catch {
          traces.push({ tool: c.function.name, input: c.function.arguments, summary: "Error: invalid JSON arguments", provenance: "unavailable" });
          return { role: "tool" as const, tool_call_id: c.id!, content: "Error: arguments were not valid JSON. Try again." };
        }
        try {
          const run = await runTool(repo, c.function.name, input);
          traces.push({ tool: c.function.name, input, summary: run.summary, provenance: run.provenance });
          run.places?.forEach((p) => placeMap.set(p.slug, p));
          if (run.journey) journey = run.journey;
          return { role: "tool" as const, tool_call_id: c.id!, content: JSON.stringify(run.result) };
        } catch (e) {
          log("warn", "ai.tool_error", { provider, tool: c.function.name, error: String(e) });
          traces.push({ tool: c.function.name, input, summary: `Error: ${String(e).slice(0, 120)}`, provenance: "unavailable" });
          return { role: "tool" as const, tool_call_id: c.id!, content: `Error: ${String(e).slice(0, 300)}` };
        }
      }),
    );
    messages.push(...results);
  }
  return finish("That took more digging than expected. Could you narrow it down a little (area, budget or time)?");

  function finish(reply: string): ChatResponse {
    const mentioned = [...placeMap.values()].filter((p) => mentionsPlace(reply, p.name));
    return {
      reply,
      places: mentioned.slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, neighbourhood: p.neighbourhood, categories: p.categories, isDemo: p.isDemo })),
      journey,
      traces,
      engine: provider,
      model,
    };
  }
}

interface CompletionResponse {
  choices?: { message?: unknown; finish_reason?: string }[];
}

async function callWithRetry(url: string, apiKey: string, body: unknown, attempt = 0): Promise<CompletionResponse> {
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
    timeoutMs: 60_000,
  });
  if (res.ok) return (await res.json()) as CompletionResponse;
  const text = (await res.text().catch(() => "")).slice(0, 300);
  if ((res.status === 429 || res.status >= 500) && attempt < 2) {
    await new Promise((r) => setTimeout(r, 800 * 2 ** attempt));
    return callWithRetry(url, apiKey, body, attempt + 1);
  }
  throw new AiProviderError(`Provider returned ${res.status}: ${text}`, res.status);
}
