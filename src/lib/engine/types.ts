export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LEVELS = ["frontier", "good", "cheapest"] as const;
export type Quality = (typeof QUALITY_LEVELS)[number];

export const QUALITY_LABELS: Record<Quality, string> = {
  frontier: "Must stay frontier",
  good: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** 3 = frontier, 2 = good, 1 = basic (fine for simple work), 0 = not recommended. */
export type Tier = 0 | 1 | 2 | 3;

export const TIER_LABELS: Record<Tier, string> = {
  3: "Frontier",
  2: "Good",
  1: "Basic",
  0: "Not recommended",
};

/** Minimum tier a model needs for each quality requirement. */
export const REQUIRED_TIER: Record<Quality, Tier> = {
  frontier: 3,
  good: 2,
  cheapest: 1,
};

export interface ModelPricing {
  /** USD per 1M input tokens (uncached). */
  inputPerM: number;
  /** USD per 1M output tokens. */
  outputPerM: number;
  /** USD per 1M cached input tokens read. null = the provider offers no caching for this model. */
  cachedInputPerM: number | null;
  /** USD per 1M tokens written to the cache. null = no write premium (writes billed at the input price). */
  cacheWritePerM: number | null;
  /** Fraction taken off for deferrable traffic (batch API or off-peak). null = not offered. */
  batchDiscount: number | null;
}

export interface ModelInfo {
  id: string;
  name: string;
  providerId: string;
  /** Provider's own size class, used for UI grouping. */
  size: "flagship" | "mid" | "small";
  pricing: ModelPricing;
  /** Quality tier for each task type. Sources in MODEL_TIERS.md. */
  tiers: Record<TaskType, Tier>;
  /** Minimum prefix length (tokens) that the provider will cache. */
  minCacheTokens: number;
  sourceUrl: string;
  note?: string;
  /** Preview / beta models can be a starting point but are never recommended for production traffic. */
  preview?: boolean;
}

export interface ProviderInfo {
  id: string;
  name: string;
  pricingUrl: string;
  openWeight?: boolean;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: Quality;
  /** 0..1 share of input tokens that is a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24 hours. */
  batchableShare: number;
  /** The team already uses prompt caching on this line. */
  alreadyCaching?: boolean;
  /** The team already sends the deferrable share through batch. */
  alreadyBatching?: boolean;
  /** Only recommend models from the provider the team already uses (contracts, compliance, data residency). */
  sameProviderOnly?: boolean;
}

export type LeverKey = "downgrade" | "routing" | "caching" | "batch";

export interface LeverStep {
  lever: LeverKey;
  /** Monthly cost after this lever is applied. */
  costAfter: number;
  /** Savings attributed to this lever (cost before − cost after). Never negative. */
  savings: number;
  applied: boolean;
  detail: string;
}

export interface ModelOption {
  modelId: string;
  monthlyCost: number;
  tier: Tier;
  tradeOff: string;
}

export interface LineResult {
  lineId: string;
  label: string;
  currentModelId: string;
  currentCost: number;
  recommendedModelId: string;
  routingTargetId: string | null;
  routingShare: number;
  steps: LeverStep[];
  optimisedCost: number;
  savings: number;
  /** Extra savings from Meterline committed capacity, on top of optimisedCost. */
  meterlineSavings: number;
  reason: string;
  options: ModelOption[];
  warnings: string[];
}

export interface ReportResult {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  meterlineMonthlySavings: number;
  leverTotals: Record<LeverKey, number>;
  verdict: "already-efficient" | "moderate" | "high";
  pricingCheckedOn: string;
}
