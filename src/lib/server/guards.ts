import { createHash } from "node:crypto";
import type { Store } from "./store";

/** Requests allowed per window, per hashed IP. Documented in ARCHITECTURE.md. */
export const LIMITS = {
  intake: { windowSec: 60 * 60, max: 10 },
  report: { windowSec: 60 * 60, max: 30 },
  lead: { windowSec: 60 * 60, max: 5 },
} as const;
export type LimitName = keyof typeof LIMITS;

/** The code never allows more than this per day, whatever the env var says. */
export const HARD_DAILY_CAP_USD = 5;

export function dailyCapUsd(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.LLM_DAILY_CAP_USD ?? "2");
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, HARD_DAILY_CAP_USD);
}

export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function hashIp(ip: string, salt = process.env.IP_HASH_SALT ?? "tokentrim"): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export interface LimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

export async function checkRateLimit(store: Store, name: LimitName, ipHash: string, now = new Date()): Promise<LimitResult> {
  const { windowSec, max } = LIMITS[name];
  const windowMs = windowSec * 1000;
  const start = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const count = await store.hit(`${name}:${ipHash}`, start);
  const retryAfterSec = Math.ceil((start.getTime() + windowMs - now.getTime()) / 1000);
  return { allowed: count <= max, retryAfterSec };
}

export function utcDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface SpendPrices {
  inputPerM: number;
  outputPerM: number;
}

export function spendPricesFromEnv(env: Record<string, string | undefined> = process.env): SpendPrices {
  // Defaults are Claude Opus 5.6 list prices, the most expensive model we'd normally configure.
  const inputPerM = Number(env.LLM_INPUT_PRICE_PER_M ?? "4");
  const outputPerM = Number(env.LLM_OUTPUT_PRICE_PER_M ?? "20");
  return {
    inputPerM: Number.isFinite(inputPerM) && inputPerM > 0 ? inputPerM : 4,
    outputPerM: Number.isFinite(outputPerM) && outputPerM > 0 ? outputPerM : 20,
  };
}

export function costUsd(prices: SpendPrices, inputTokens: number, outputTokens: number): number {
  return (inputTokens * prices.inputPerM + outputTokens * prices.outputPerM) / 1_000_000;
}

/**
 * Reserve the worst-case cost of one call before making it, then settle to the real cost after.
 * Because the reservation is atomic, concurrent visitors can never push the day past the cap.
 */
export async function withSpendCap<T extends { inputTokens: number; outputTokens: number }>(
  store: Store,
  opts: { capUsd: number; prices: SpendPrices; worstInputTokens: number; worstOutputTokens: number; day?: string },
  run: () => Promise<T>,
): Promise<{ ok: true; value: T } | { ok: false; reason: "cap" }> {
  const day = opts.day ?? utcDay();
  const reserved = costUsd(opts.prices, opts.worstInputTokens, opts.worstOutputTokens);
  if (opts.capUsd <= 0 || !(await store.reserveSpend(day, reserved, opts.capUsd))) {
    return { ok: false, reason: "cap" };
  }
  try {
    const value = await run();
    const actual = costUsd(opts.prices, value.inputTokens, value.outputTokens);
    await store.adjustSpend(day, Math.min(0, actual - reserved));
    return { ok: true, value };
  } catch (error) {
    // A failed call may still have been billed; keep the reservation unless we know usage.
    const usage = (error as { usage?: { inputTokens: number; outputTokens: number } }).usage;
    if (usage) await store.adjustSpend(day, Math.min(0, costUsd(opts.prices, usage.inputTokens, usage.outputTokens) - reserved));
    throw error;
  }
}

/** Rough token estimate for budgeting: never under-estimates English text (≈4 chars per token). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3);
}
