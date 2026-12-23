import { describe, expect, it } from "vitest";
import {
  bestCostOn,
  calculateLine,
  calculateReport,
  cacheWritesPerMonth,
  METERLINE_DISCOUNT,
  monthlyCost,
} from "@/lib/engine/engine";
import { getModel, MODELS } from "@/data/models";
import { REQUIRED_TIER, TASK_TYPES, QUALITY_LEVELS, type WorkloadLine } from "@/lib/engine/types";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 3000,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good",
    cachedPrefixShare: 0.6,
    batchableShare: 0.2,
    ...overrides,
  };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("cost engine", () => {
  it("prices the current setup from published per-token prices", () => {
    // GPT-6.3 Astra: $8 in / $40 out per 1M. 100k requests × (3000 in, 400 out)
    // = 300M in × $8 + 40M out × $40 = $2,400 + $1,600 = $4,000.
    const r = calculateLine(line());
    expect(r.currentCost).toBeCloseTo(4000, 6);
  });

  it("never double-counts: lever savings add up exactly to current minus optimised", () => {
    for (const task of TASK_TYPES) {
      for (const quality of QUALITY_LEVELS) {
        const r = calculateLine(line({ taskType: task, quality }));
        const leverSum = sum(r.steps.map((s) => s.savings));
        expect(leverSum).toBeCloseTo(r.currentCost - r.optimisedCost, 6);
        expect(r.optimisedCost).toBeGreaterThanOrEqual(0);
        r.steps.forEach((s) => expect(s.savings).toBeGreaterThanOrEqual(0));
      }
    }
  });

  it("measures caching savings on the recommended model, not the one being replaced", () => {
    const l = line({ taskType: "classification", quality: "cheapest", batchableShare: 0 });
    const r = calculateLine(l);
    expect(r.recommendedModelId).not.toBe("gpt-6.3-astra");
    const cachingStep = r.steps.find((s) => s.lever === "caching")!;
    // Caching savings if we (wrongly) used the old flagship's prices would be far larger.
    const astra = getModel("gpt-6.3-astra")!;
    const naiveCaching =
      monthlyCost(astra, l, l.requestsPerMonth, { caching: false, batch: false }) -
      monthlyCost(astra, l, l.requestsPerMonth, { caching: true, batch: false });
    expect(cachingStep.savings).toBeLessThan(naiveCaching / 10);
    // And the total can never exceed what the team spends today.
    expect(sum(r.steps.map((s) => s.savings))).toBeLessThanOrEqual(r.currentCost + 1e-9);
  });

  it("only recommends models that meet the quality requirement for the task", () => {
    for (const task of TASK_TYPES) {
      for (const quality of QUALITY_LEVELS) {
        const r = calculateLine(line({ taskType: task, quality }));
        const rec = getModel(r.recommendedModelId)!;
        expect(rec.tiers[task]).toBeGreaterThanOrEqual(REQUIRED_TIER[quality]);
      }
    }
  });

  it("never recommends a setup that costs more than today, for every model as the starting point", () => {
    for (const m of MODELS) {
      for (const task of TASK_TYPES) {
        const r = calculateLine(line({ modelId: m.id, taskType: task, quality: "frontier" }));
        expect(r.optimisedCost).toBeLessThanOrEqual(r.currentCost + 1e-9);
        expect(r.savings).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("skips caching when the repeated prefix is below the provider minimum, and batch when nothing can wait", () => {
    const r = calculateLine(
      line({ modelId: "claude-haiku-5-5", taskType: "classification", quality: "cheapest", avgInputTokens: 800, cachedPrefixShare: 0.5, batchableShare: 0 }),
    );
    expect(r.steps.find((s) => s.lever === "caching")!.savings).toBe(0);
    expect(r.steps.find((s) => s.lever === "batch")!.savings).toBe(0);
  });

  it("gives no caching or batch credit when the team already uses them", () => {
    const r = calculateLine(
      line({ modelId: "claude-sonnet-5-6", quality: "frontier", alreadyCaching: true, alreadyBatching: true }),
    );
    expect(r.steps.find((s) => s.lever === "caching")!.savings).toBe(0);
    expect(r.steps.find((s) => s.lever === "batch")!.savings).toBe(0);
  });

  it("amortises cache writes: at most one write per 5-minute window", () => {
    expect(cacheWritesPerMonth(100)).toBe(100);
    expect(cacheWritesPerMonth(1_000_000)).toBe(8640);
  });

  it("applies Meterline's 20% only to synchronous spend, on top of the optimised cost", () => {
    const l = line({ modelId: "claude-opus-5-6", quality: "frontier", batchableShare: 0.5 });
    const r = calculateLine(l);
    expect(r.meterlineSavings).toBeGreaterThan(0);
    expect(r.meterlineSavings).toBeLessThan(r.optimisedCost * METERLINE_DISCOUNT + 1e-9);
  });

  it("calls a small, already-cheap workload efficient instead of inventing savings", () => {
    const report = calculateReport([
      line({ modelId: "mistral-5-nano", taskType: "classification", quality: "cheapest", requestsPerMonth: 20_000, avgInputTokens: 500, avgOutputTokens: 20, cachedPrefixShare: 0, batchableShare: 0 }),
    ]);
    expect(report.verdict).toBe("already-efficient");
    expect(report.monthlySavings).toBeLessThan(50);
  });

  it("flags high-savings workloads and sums lines correctly", () => {
    const report = calculateReport([
      line(),
      line({ id: "l2", label: "Ticket tagging", taskType: "classification", quality: "cheapest", requestsPerMonth: 200_000, avgInputTokens: 1500, avgOutputTokens: 50, batchableShare: 1 }),
    ]);
    expect(report.verdict).toBe("high");
    expect(report.currentMonthly).toBeCloseTo(sum(report.lines.map((l) => l.currentCost)), 6);
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
    expect(sum(Object.values(report.leverTotals))).toBeCloseTo(report.monthlySavings, 6);
  });

  it("ranks the top three options by fully optimised cost", () => {
    const l = line({ quality: "good" });
    const r = calculateLine(l);
    expect(r.options.length).toBe(3);
    const costs = r.options.map((o) => o.monthlyCost);
    expect([...costs].sort((a, b) => a - b)).toEqual(costs);
    expect(r.options[0]!.monthlyCost).toBeCloseTo(bestCostOn(getModel(r.recommendedModelId)!, l), 6);
  });
});

describe("recommendation constraints", () => {
  it("never recommends a preview model, and respects 'stay with my provider'", () => {
    for (const task of TASK_TYPES) {
      for (const quality of QUALITY_LEVELS) {
        const r = calculateLine(line({ modelId: "claude-opus-5-6", taskType: task, quality, sameProviderOnly: true }));
        const rec = getModel(r.recommendedModelId)!;
        expect(rec.preview).toBeFalsy();
        expect(rec.providerId).toBe("anthropic");
        if (r.routingTargetId) expect(getModel(r.routingTargetId)!.providerId).toBe("anthropic");
      }
    }
  });
});
