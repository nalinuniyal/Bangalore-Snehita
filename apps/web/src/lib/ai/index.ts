import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { ChatContext, ChatResponse, ChatTurn } from "@snehita/shared";
import { activeAiProvider, aiProviderLabel } from "../env";
import type { Repository } from "../data";
import { runClaudeChat } from "./claude";
import { AiProviderError, runCompatChat } from "./openai-compatible";

/** Runs chat on whichever AI provider is configured (see AI_PROVIDER in .env.example). */
export async function runAiChat(repo: Repository, turns: ChatTurn[], ctx: ChatContext, nowIst: string): Promise<ChatResponse> {
  const provider = activeAiProvider();
  switch (provider) {
    case "xai":
    case "gemini":
    case "groq":
      return runCompatChat(provider, repo, turns, ctx, nowIst);
    case "anthropic":
      return runClaudeChat(repo, turns, ctx, nowIst);
    default:
      throw new AiProviderError("No AI provider configured");
  }
}

/** HTTP status of a provider error, whichever SDK or transport raised it. */
export function aiErrorStatus(e: unknown): number | undefined {
  if (e instanceof AiProviderError) return e.status;
  if (e instanceof Anthropic.APIError) return e.status;
  return undefined;
}

export function aiFailureNotice(e: unknown) {
  const status = aiErrorStatus(e);
  const name = aiProviderLabel();
  if (status === 429) return `${name} is busy right now, so this answer comes from offline mode.`;
  if (status === 401 || status === 403) return `The ${name} API key was rejected, so this answer comes from offline mode. An admin should check the Setup page.`;
  return `${name} hit a snag, so this answer comes from offline mode.`;
}
