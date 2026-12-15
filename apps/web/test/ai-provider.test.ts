import { afterEach, describe, expect, it, vi } from "vitest";

// env is read at import time, so set keys before importing the modules under test.
process.env.AI_PROVIDER = "auto";
process.env.XAI_API_KEY = "test-xai";
delete process.env.ANTHROPIC_API_KEY;

const { activeAiProvider } = await import("@/lib/env");
const { runCompatChat } = await import("@/lib/ai/openai-compatible");
const { DemoRepository } = await import("@/lib/data/demo-repository");

afterEach(() => vi.unstubAllGlobals());

describe("AI provider selection", () => {
  it("auto picks xAI when only XAI_API_KEY is set", () => {
    expect(activeAiProvider()).toBe("xai");
  });
});

describe("OpenAI-compatible tool loop", () => {
  it("runs a tool call, echoes provider extras, and returns the final answer", async () => {
    const bodies: any[] = [];
    const replies = [
      {
        choices: [{
          finish_reason: "tool_calls",
          message: {
            role: "assistant",
            content: null,
            tool_calls: [{
              id: "call_1", type: "function",
              function: { name: "search_places", arguments: JSON.stringify({ query: "dosa" }) },
              extra_content: { google: { thought_signature: "sig123" } },
            }],
          },
        }],
      },
      { choices: [{ finish_reason: "stop", message: { role: "assistant", content: "Try CTR in Malleshwaram for benne dosa." } }] },
    ];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify(replies[bodies.length - 1]), { status: 200 });
    }));

    const r = await runCompatChat("xai", new DemoRepository(), [{ role: "user", content: "best dosa?" }], {}, "Monday, 09:00");
    expect(r.engine).toBe("xai");
    expect(r.model).toBe("grok-4.7");
    expect(r.traces[0].tool).toBe("search_places");
    expect(r.places.map((p) => p.slug)).toContain("ctr-malleshwaram");
    // second request carries the assistant tool call (with its signature) and the tool result
    const second = bodies[1].messages;
    expect(second.at(-2).tool_calls[0].extra_content.google.thought_signature).toBe("sig123");
    expect(second.at(-1)).toMatchObject({ role: "tool", tool_call_id: "call_1" });
    expect(bodies[0].tools.length).toBeGreaterThan(3);
  });

  it("throws a status-bearing error on auth failure (route falls back to offline)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad key", { status: 401 })));
    await expect(runCompatChat("xai", new DemoRepository(), [{ role: "user", content: "hi" }], {}, "x")).rejects.toMatchObject({ status: 401 });
  });
});
