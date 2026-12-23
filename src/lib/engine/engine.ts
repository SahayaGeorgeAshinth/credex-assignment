import { MODELS, getModel, PRICING_CHECKED_ON } from "@/data/models";
import {
  REQUIRED_TIER,
  TIER_LABELS,
  type LeverKey,
  type LeverStep,
  type LineResult,
  type ModelInfo,
  type ModelOption,
  type Quality,
  type ReportResult,
  type TaskType,
  type WorkloadLine,
} from "./types";

/**
 * Deterministic cost engine. No LLM is involved anywhere in this file.
 *
 * Levers are applied in a fixed order, each on the output of the one before:
 *   1. Model downgrade  – changes the price list every later lever uses.
 *   2. Routing          – splits remaining traffic between the chosen model and a small model.
 *   3. Prompt caching   – applied to the input tokens of whichever model each request now uses.
 *   4. Batch / off-peak – applied to what the deferrable share now costs (cached tokens included).
 *   5. Meterline committed capacity (20% off list) – reported separately, on synchronous spend only.
 * Because every lever is measured as "cost before − cost after" on the running total, the lever
 * savings always sum exactly to current − optimised. Nothing can be counted twice.
 */

export const MINUTES_PER_MONTH = 30 * 24 * 60;
/** We assume a 5-minute cache lifetime and that traffic is spread evenly over the month. */
export const CACHE_TTL_MINUTES = 5;
export const METERLINE_DISCOUNT = 0.2;

/**
 * Assumed share of requests that are "easy" enough for a small model, by task type.
 * Based on typical traffic mixes: classification/extraction is mostly simple; agentic work is mostly hard.
 * See ARCHITECTURE.md ("Routing assumption").
 */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  classification: 0.6,
  summarisation: 0.4,
  chat: 0.3,
  rag: 0.3,
  code: 0.2,
  agentic: 0.1,
};
/** Teams that need frontier quality get half the routing share: we only route the clearly trivial requests. */
export const ROUTING_QUALITY_FACTOR: Record<Quality, number> = { frontier: 0.5, good: 1, cheapest: 1 };

/** Savings below this, or below 10% of spend, count as "already efficient". */
export const EFFICIENT_SAVINGS_USD = 50;
export const HIGH_SAVINGS_USD = 1000;

const PER_M = 1_000_000;

export interface CostOptions {
  caching: boolean;
  batch: boolean;
}

/** Number of cache writes in a month: one per cache lifetime window that sees traffic, never more than requests. */
export function cacheWritesPerMonth(requests: number): number {
  const windows = MINUTES_PER_MONTH / CACHE_TTL_MINUTES;
  return Math.min(requests, windows);
}

/** Whether caching can be used for this line on this model. */
export function cachingApplies(model: ModelInfo, line: WorkloadLine): boolean {
  const prefixTokens = line.avgInputTokens * clamp01(line.cachedPrefixShare);
  return model.pricing.cachedInputPerM !== null && prefixTokens >= model.minCacheTokens;
}

/**
 * Monthly cost of sending `requests` requests of this line's shape to `model`.
 * Pure function of its inputs.
 */
export function monthlyCost(
  model: ModelInfo,
  line: WorkloadLine,
  requests: number,
  opts: CostOptions,
): number {
  if (requests <= 0) return 0;
  const p = model.pricing;
  const inTok = Math.max(0, line.avgInputTokens);
  const outTok = Math.max(0, line.avgOutputTokens);

  const outputCost = (requests * outTok * p.outputPerM) / PER_M;

  let inputCost: number;
  if (opts.caching && cachingApplies(model, line)) {
    const prefix = inTok * clamp01(line.cachedPrefixShare);
    const rest = inTok - prefix;
    const writes = cacheWritesPerMonth(requests);
    const reads = requests - writes;
    const writePrice = p.cacheWritePerM ?? p.inputPerM;
    const readPrice = p.cachedInputPerM ?? p.inputPerM;
    inputCost =
      (requests * rest * p.inputPerM + writes * prefix * writePrice + reads * prefix * readPrice) / PER_M;
    // Caching must never make a line more expensive (tiny volumes): fall back to uncached.
    inputCost = Math.min(inputCost, (requests * inTok * p.inputPerM) / PER_M);
  } else {
    inputCost = (requests * inTok * p.inputPerM) / PER_M;
  }

  const total = inputCost + outputCost;
  if (opts.batch && p.batchDiscount !== null) {
    const b = clamp01(line.batchableShare);
    return total * (1 - b * p.batchDiscount);
  }
  return total;
}

/** Cost of the line on a model with all self-serve levers (caching + batch) switched on. */
export function bestCostOn(model: ModelInfo, line: WorkloadLine): number {
  return monthlyCost(model, line, line.requestsPerMonth, { caching: true, batch: true });
}

/** Models we are willing to recommend for this line: production (non-preview), optionally same provider. */
function recommendable(line: WorkloadLine): ModelInfo[] {
  const current = getModel(line.modelId);
  return MODELS.filter(
    (m) => !m.preview && (!line.sameProviderOnly || !current || m.providerId === current.providerId),
  );
}

export function eligibleModels(line: WorkloadLine): ModelInfo[] {
  const need = REQUIRED_TIER[line.quality];
  return recommendable(line).filter((m) => m.tiers[line.taskType] >= need);
}

/** Cheapest recommendable model that is fine for easy requests of this task (tier ≥ basic). */
export function routingTarget(line: WorkloadLine): ModelInfo | undefined {
  const candidates = recommendable(line).filter((m) => m.tiers[line.taskType] >= 1);
  return candidates
    .map((m) => ({ m, c: bestCostOn(m, line) }))
    .sort((a, b) => a.c - b.c || a.m.id.localeCompare(b.m.id))[0]?.m;
}

function tradeOffFor(option: ModelInfo, current: ModelInfo, task: TaskType): string {
  const parts: string[] = [];
  if (option.id === current.id) parts.push("No migration work");
  else if (option.providerId === current.providerId) parts.push("Same provider, small code change");
  else parts.push("New provider: new API key, prompt re-testing");
  const diff = option.tiers[task] - current.tiers[task];
  if (diff < 0) parts.push("lower quality tier, test on your own prompts first");
  if (diff > 0) parts.push("higher quality tier");
  if (option.pricing.batchDiscount === null) parts.push("no batch discount");
  if (option.pricing.cachedInputPerM === null) parts.push("no prompt caching");
  if (option.preview) parts.push("preview model");
  if (option.note) parts.push(option.note.replace(/\.$/, ""));
  return parts.join("; ") + ".";
}

export function calculateLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);
  const warnings: string[] = [];
  const R = Math.max(0, line.requestsPerMonth);

  // Baseline: what the team pays today, honouring levers they already use.
  const baseline = monthlyCost(current, line, R, {
    caching: !!line.alreadyCaching,
    batch: !!line.alreadyBatching,
  });

  const need = REQUIRED_TIER[line.quality];
  const currentTier = current.tiers[line.taskType];
  if (currentTier < need) {
    warnings.push(
      `${current.name} is rated ${TIER_LABELS[currentTier]} for this task, below what you asked for. We kept it as an option but didn't recommend anything weaker.`,
    );
  }

  // 1. Downgrade: choose the model with the lowest fully-optimised cost among eligible ones.
  // The current model is always a candidate, so we never recommend a switch that costs more.
  const candidates = new Map<string, ModelInfo>();
  for (const m of eligibleModels(line)) candidates.set(m.id, m);
  candidates.set(current.id, current);
  const ranked = [...candidates.values()]
    .map((m) => ({ m, c: bestCostOn(m, line) }))
    .sort((a, b) => a.c - b.c || (a.m.id === current.id ? -1 : b.m.id === current.id ? 1 : a.m.id.localeCompare(b.m.id)));
  const chosen = ranked[0]!.m;

  const steps: LeverStep[] = [];
  let running = baseline;

  const afterDowngrade =
    chosen.id === current.id
      ? baseline
      : monthlyCost(chosen, line, R, { caching: !!line.alreadyCaching, batch: !!line.alreadyBatching });
  pushStep(steps, "downgrade", running, Math.min(running, afterDowngrade),
    chosen.id === current.id
      ? "Your current model is already the cheapest that meets your quality bar."
      : `Switch from ${current.name} to ${chosen.name}.`);
  running = Math.min(running, afterDowngrade);

  // 2. Routing: easy requests go to the cheapest basic-tier model, the rest stay on the chosen model.
  const target = routingTarget(line);
  const share = ROUTING_EASY_SHARE[line.taskType] * ROUTING_QUALITY_FACTOR[line.quality];
  let routingShare = 0;
  let routingTargetId: string | null = null;
  const keepOpts = { caching: !!line.alreadyCaching, batch: !!line.alreadyBatching };
  if (target && target.id !== chosen.id && R > 0 && share > 0) {
    // Decide on fully-optimised costs (what the team would really run), attribute on the running total.
    const full = { caching: true, batch: true };
    const routedFull =
      monthlyCost(chosen, line, R * (1 - share), full) + monthlyCost(target, line, R * share, full);
    const routed = Math.min(
      running,
      monthlyCost(chosen, line, R * (1 - share), keepOpts) + monthlyCost(target, line, R * share, keepOpts),
    );
    if (routedFull < bestCostOn(chosen, line) - 1e-9) {
      routingShare = share;
      routingTargetId = target.id;
      pushStep(steps, "routing", running, routed,
        `Send about ${Math.round(share * 100)}% of easy requests to ${target.name}, keep the rest on ${chosen.name}.`);
      running = routed;
    }
  }
  if (!routingTargetId) {
    pushStep(steps, "routing", running, running,
      target?.id === chosen.id ? "You'd already be on the cheapest capable model." : "Routing wouldn't lower the cost here.");
  }

  // Helper: cost of the current traffic split with a given set of levers.
  const splitCost = (opts: CostOptions) => {
    if (!routingTargetId) return monthlyCost(chosen, line, R, opts);
    const tgt = getModel(routingTargetId)!;
    return monthlyCost(chosen, line, R * (1 - routingShare), opts) + monthlyCost(tgt, line, R * routingShare, opts);
  };

  // 3. Caching on the models the traffic now uses.
  const withCache = splitCost({ caching: true, batch: !!line.alreadyBatching });
  const cacheDetail = line.alreadyCaching
    ? "You already cache your prompt prefix."
    : cachingApplies(chosen, line)
      ? `Cache the repeated ${Math.round(line.cachedPrefixShare * 100)}% prefix of each prompt on ${chosen.name}.`
      : chosen.pricing.cachedInputPerM === null
        ? `${chosen.name} has no prompt caching.`
        : "The repeated prefix is too short to cache.";
  pushStep(steps, "caching", running, Math.min(running, withCache), cacheDetail);
  running = Math.min(running, withCache);

  // 4. Batch / off-peak for the deferrable share.
  const withBatch = splitCost({ caching: true, batch: true });
  const batchDetail = line.alreadyBatching
    ? "You already batch your deferrable requests."
    : line.batchableShare <= 0
      ? "None of these requests can wait, so batch pricing doesn't apply."
      : chosen.pricing.batchDiscount === null
        ? `${chosen.name} has no batch discount.`
        : chosen.providerId === "deepseek"
          ? `Run the ${Math.round(line.batchableShare * 100)}% of requests that can wait in DeepSeek's off-peak hours (50% off).`
          : `Send the ${Math.round(line.batchableShare * 100)}% of requests that can wait through the batch API (${Math.round((chosen.pricing.batchDiscount ?? 0) * 100)}% off).`;
  // withBatch is the real cost of the final plan; it is always ≤ the running total because caching
  // and batch can only lower cost, so the last step closes the chain exactly.
  pushStep(steps, "batch", running, Math.min(running, withBatch), batchDetail);
  running = Math.min(running, withBatch);

  const optimised = running;
  if (Math.abs(optimised - withBatch) > 1e-6) {
    throw new Error("Cost engine invariant broken: optimised cost does not match the final plan.");
  }

  // 5. Meterline committed capacity: 20% off list on synchronous (non-deferrable) spend only.
  // Batch and off-peak rates are already discounted, so we assume the commitment does not stack on them.
  const syncShare = chosen.pricing.batchDiscount === null ? 1 : 1 - clamp01(line.batchableShare);
  const syncSpend = splitCost({ caching: true, batch: false }) * syncShare;
  const meterlineSavings = Math.min(optimised, syncSpend * METERLINE_DISCOUNT);

  const options: ModelOption[] = ranked.slice(0, 3).map(({ m, c }) => ({
    modelId: m.id,
    monthlyCost: c,
    tier: m.tiers[line.taskType],
    tradeOff: tradeOffFor(m, current, line.taskType),
  }));

  const savings = Math.max(0, baseline - optimised);
  return {
    lineId: line.id,
    label: line.label,
    currentModelId: current.id,
    currentCost: baseline,
    recommendedModelId: chosen.id,
    routingTargetId,
    routingShare,
    steps,
    optimisedCost: optimised,
    savings,
    meterlineSavings,
    reason: reasonFor(line, current, chosen, steps, savings, baseline),
    options,
    warnings,
  };
}

function reasonFor(
  line: WorkloadLine,
  current: ModelInfo,
  chosen: ModelInfo,
  steps: LeverStep[],
  savings: number,
  baseline: number,
): string {
  if (baseline <= 0) return "No traffic on this line, so there's nothing to save.";
  if (savings < 0.01) return `${current.name} is already the cheapest setup we can stand behind for this task.`;
  const top = [...steps].sort((a, b) => b.savings - a.savings)[0]!;
  if (top.lever === "downgrade") {
    return `${chosen.name} is rated ${TIER_LABELS[chosen.tiers[line.taskType]]} for ${line.taskType === "rag" ? "RAG" : line.taskType} work, which meets your "${line.quality}" bar, at a lower price.`;
  }
  if (top.lever === "caching") return "Most of each prompt repeats, so caching the prefix is the biggest win.";
  if (top.lever === "batch") return "A large share of requests can wait, so batch pricing halves their cost.";
  return "Many requests are simple enough for a small model, so routing them saves the most.";
}

function pushStep(steps: LeverStep[], lever: LeverKey, before: number, after: number, detail: string) {
  const savings = Math.max(0, before - after);
  steps.push({ lever, costAfter: before - savings, savings, applied: savings > 1e-9, detail });
}

export function calculateReport(lines: WorkloadLine[]): ReportResult {
  const results = lines.map(calculateLine);
  const currentMonthly = sum(results.map((r) => r.currentCost));
  const optimisedMonthly = sum(results.map((r) => r.optimisedCost));
  const monthlySavings = Math.max(0, currentMonthly - optimisedMonthly);
  const leverTotals: Record<LeverKey, number> = { downgrade: 0, routing: 0, caching: 0, batch: 0 };
  for (const r of results) for (const s of r.steps) leverTotals[s.lever] += s.savings;
  const efficient =
    monthlySavings < EFFICIENT_SAVINGS_USD || (currentMonthly > 0 && monthlySavings / currentMonthly < 0.1);
  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    meterlineMonthlySavings: sum(results.map((r) => r.meterlineSavings)),
    leverTotals,
    verdict: efficient ? "already-efficient" : monthlySavings > HIGH_SAVINGS_USD ? "high" : "moderate",
    pricingCheckedOn: PRICING_CHECKED_ON,
  };
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}
