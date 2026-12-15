import { describe, expect, it } from "vitest";
import { DemoRepository } from "@/lib/data/demo-repository";
import { runOfflineChat } from "@/lib/ai/offline";
import { rateLimit } from "@/lib/rate-limit";
import { decodePolyline } from "@/lib/polyline";

const repo = new DemoRepository();
const ask = (content: string, ctx = {}) => runOfflineChat(repo, [{ role: "user", content }], ctx);

describe("offline Snehita engine", () => {
  it("answers dosa questions from the catalogue and labels itself offline", async () => {
    const r = await ask("where can I get a good dosa?");
    expect(r.engine).toBe("offline");
    expect(r.notice).toBeTruthy();
    expect(r.places.map((p) => p.slug)).toEqual(expect.arrayContaining(["ctr-malleshwaram"]));
  });

  it("asks for 21+ confirmation before beer recommendations", async () => {
    const r = await ask("what beer should I order at Toit?");
    expect(r.reply).toMatch(/21/);
    expect(r.reply).not.toMatch(/Tintin Toit/);
  });

  it("never invents events", async () => {
    const r = await ask("what events are on this weekend?");
    expect(r.reply.toLowerCase()).toMatch(/verified|no .*source|don't have/);
  });

  it("labels traffic answers as estimates without a Routes key", async () => {
    const r = await ask("best time to leave Whitefield for Indiranagar");
    expect(r.journey?.provider).not.toBe("google-routes");
    expect(r.reply.toLowerCase()).toMatch(/estimat/);
  });
});

describe("rate limiter", () => {
  it("blocks after the limit in a window", () => {
    const key = `t:${Math.random()}`;
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(false);
  });
});

describe("polyline", () => {
  it("decodes Google's reference example", () => {
    const pts = decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@");
    expect(pts[0][0]).toBeCloseTo(38.5, 4);
    expect(pts[0][1]).toBeCloseTo(-120.2, 4);
    expect(pts).toHaveLength(3);
  });
});
