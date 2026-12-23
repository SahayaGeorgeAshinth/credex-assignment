import { describe, expect, it } from "vitest";
import { checkRateLimit, dailyCapUsd, HARD_DAILY_CAP_USD, LIMITS, withSpendCap } from "@/lib/server/guards";
import { createMemoryStore } from "@/lib/server/store";

describe("abuse protection", () => {
  it("never allows a daily LLM cap above $5, whatever the environment says", () => {
    expect(dailyCapUsd({ LLM_DAILY_CAP_USD: "500" } as NodeJS.ProcessEnv)).toBe(HARD_DAILY_CAP_USD);
    expect(dailyCapUsd({ LLM_DAILY_CAP_USD: "2" } as NodeJS.ProcessEnv)).toBe(2);
    expect(dailyCapUsd({ LLM_DAILY_CAP_USD: "abc" } as NodeJS.ProcessEnv)).toBe(0);
  });

  it("stops LLM calls once the day's reserved spend would pass the cap", async () => {
    const store = createMemoryStore();
    const prices = { inputPerM: 4, outputPerM: 20 };
    // Worst case per call: 2,000 in + 2,000 out = $0.008 + $0.04 = $0.048.
    const opts = { capUsd: 0.1, prices, worstInputTokens: 2000, worstOutputTokens: 2000, day: "2026-12-23" };
    let calls = 0;
    const run = async () => ({ inputTokens: 2000, outputTokens: 2000, n: ++calls });
    expect((await withSpendCap(store, opts, run)).ok).toBe(true);
    expect((await withSpendCap(store, opts, run)).ok).toBe(true);
    const third = await withSpendCap(store, opts, run);
    expect(third).toEqual({ ok: false, reason: "cap" });
    expect(calls).toBe(2); // the third call never reached the provider
    expect(await store.spendFor("2026-12-23")).toBeLessThanOrEqual(0.1);
  });

  it("refunds the unused part of a reservation after a cheap call", async () => {
    const store = createMemoryStore();
    const opts = { capUsd: 1, prices: { inputPerM: 4, outputPerM: 20 }, worstInputTokens: 2000, worstOutputTokens: 2000, day: "d" };
    await withSpendCap(store, opts, async () => ({ inputTokens: 1000, outputTokens: 100 }));
    expect(await store.spendFor("d")).toBeCloseTo(0.006, 6);
  });

  it("rate-limits each hashed IP per window", async () => {
    const store = createMemoryStore();
    const now = new Date("2026-12-23T10:15:00Z");
    for (let i = 0; i < LIMITS.lead.max; i++) {
      expect((await checkRateLimit(store, "lead", "ip-a", now)).allowed).toBe(true);
    }
    expect((await checkRateLimit(store, "lead", "ip-a", now)).allowed).toBe(false);
    expect((await checkRateLimit(store, "lead", "ip-b", now)).allowed).toBe(true);
    const nextHour = new Date("2026-12-23T11:00:01Z");
    expect((await checkRateLimit(store, "lead", "ip-a", nextHour)).allowed).toBe(true);
  });
});
