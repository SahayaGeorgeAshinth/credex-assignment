import type { ModelInfo, ProviderInfo, TaskType, Tier } from "@/lib/engine/types";

/**
 * Model catalog. Every price is USD per 1M tokens and traces to PRICING_SOURCES.md.
 * Every tier traces to MODEL_TIERS.md. Update both files together with this one.
 */
export const PRICING_CHECKED_ON = "2026-12-23";

export const PROVIDERS: ProviderInfo[] = [
  { id: "openai", name: "OpenAI", pricingUrl: "https://developers.openai.com/api/docs/pricing" },
  { id: "anthropic", name: "Anthropic", pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing" },
  { id: "google", name: "Google Gemini", pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing" },
  { id: "mistral", name: "Mistral", pricingUrl: "https://docs.mistral.ai/inference/pricing" },
  { id: "deepseek", name: "DeepSeek", pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing" },
  { id: "groq", name: "Groq (open-weight)", pricingUrl: "https://console.groq.com/docs/models", openWeight: true },
  { id: "together", name: "Together AI (open-weight)", pricingUrl: "https://www.together.ai/pricing", openWeight: true },
];

/** Tier tuple in TASK_TYPES order: chat, classification, summarisation, code, rag, agentic. */
type TierTuple = [Tier, Tier, Tier, Tier, Tier, Tier];
const ORDER: TaskType[] = ["chat", "classification", "summarisation", "code", "rag", "agentic"];
function t(tuple: TierTuple): Record<TaskType, Tier> {
  return Object.fromEntries(ORDER.map((k, i) => [k, tuple[i]])) as Record<TaskType, Tier>;
}

const MIN_CACHE = 1024;

export const MODELS: ModelInfo[] = [
  // OpenAI
  {
    id: "gpt-6.3-astra", name: "GPT-6.3 Astra", providerId: "openai", size: "flagship",
    pricing: { inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.4, cacheWritePerM: 10, batchDiscount: 0.5 },
    tiers: t([3, 3, 3, 3, 3, 3]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    id: "gpt-6.2-sol", name: "GPT-6.2 Sol", providerId: "openai", size: "mid",
    pricing: { inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5 },
    tiers: t([3, 3, 3, 2, 3, 2]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    id: "gpt-6.1-terra", name: "GPT-6.1 Terra", providerId: "openai", size: "mid",
    pricing: { inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.05, cacheWritePerM: 1.25, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 1, 2, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    id: "gpt-6-luna", name: "GPT-6 Luna", providerId: "openai", size: "small",
    pricing: { inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5 },
    tiers: t([1, 2, 2, 1, 1, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  // Anthropic
  {
    id: "claude-fable-5-2", name: "Claude Fable 5.2", providerId: "anthropic", size: "flagship",
    pricing: { inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.2, cacheWritePerM: 10, batchDiscount: 0.5 },
    tiers: t([3, 3, 3, 3, 3, 3]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-opus-5-6", name: "Claude Opus 5.6", providerId: "anthropic", size: "flagship",
    pricing: { inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, cacheWritePerM: 5, batchDiscount: 0.5 },
    tiers: t([3, 3, 3, 3, 3, 3]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-sonnet-5-6", name: "Claude Sonnet 5.6", providerId: "anthropic", size: "mid",
    pricing: { inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5 },
    tiers: t([3, 3, 3, 3, 3, 2]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-haiku-5-5", name: "Claude Haiku 5.5", providerId: "anthropic", size: "small",
    pricing: { inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5 },
    tiers: t([1, 2, 2, 1, 2, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    note: "Prompts over 100K tokens cost more ($0.50 in / $2.50 out).",
  },
  // Google
  {
    id: "gemini-4-argon", name: "Gemini 4 Argon", providerId: "google", size: "flagship",
    pricing: { inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([3, 3, 3, 3, 3, 3]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "gemini-3.1-pro-preview", preview: true, name: "Gemini 3.1 Pro (preview)", providerId: "google", size: "flagship",
    pricing: { inputPerM: 2, outputPerM: 12, cachedInputPerM: 0.2, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 2, 2, 2]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    note: "Preview model. Prompts over 200K tokens cost more ($4 in / $18 out).",
  },
  {
    id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", providerId: "google", size: "mid",
    pricing: { inputPerM: 1.5, outputPerM: 7.5, cachedInputPerM: 0.15, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 2, 2, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    note: "Uses the list price from 1 Jan 2027. The promotional $0.75 / $3.75 ends 31 Dec 2026.",
  },
  {
    id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", providerId: "google", size: "small",
    pricing: { inputPerM: 0.3, outputPerM: 2.5, cachedInputPerM: 0.03, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([1, 2, 2, 1, 1, 0]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  // Mistral
  {
    id: "mistral-large-4-0", name: "Mistral Large 4", providerId: "mistral", size: "flagship",
    pricing: { inputPerM: 0.7, outputPerM: 2.1, cachedInputPerM: 0.07, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 1, 2, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
  },
  {
    id: "mistral-5-flash", preview: true, name: "Mistral 5 Flash", providerId: "mistral", size: "mid",
    pricing: { inputPerM: 0.21, outputPerM: 0.6, cachedInputPerM: 0.025, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 2, 2, 2]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    note: "Public preview.",
  },
  {
    id: "mistral-5-nano", preview: true, name: "Mistral 5 Nano", providerId: "mistral", size: "small",
    pricing: { inputPerM: 0.105, outputPerM: 0.3, cachedInputPerM: 0.0125, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([1, 2, 2, 1, 1, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    note: "Public preview.",
  },
  // DeepSeek (only two current models; "batch" here means DeepSeek's 50% off-peak rate)
  {
    id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", providerId: "deepseek", size: "flagship",
    pricing: { inputPerM: 1.32, outputPerM: 3.96, cachedInputPerM: 0.044, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 2, 2, 2]), minCacheTokens: 64,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    note: "Peak-hour list price. Deferrable traffic can run off-peak at 50% off.",
  },
  {
    id: "deepseek-flash", name: "DeepSeek V4.1 Flash", providerId: "deepseek", size: "small",
    pricing: { inputPerM: 0.3, outputPerM: 1.2, cachedInputPerM: 0.006, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 2, 2, 1]), minCacheTokens: 64,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    note: "Peak-hour list price. Deferrable traffic can run off-peak at 50% off.",
  },
  // Groq (hosted open-weight)
  {
    id: "openai/gpt-oss-120b", name: "GPT OSS 120B (Groq)", providerId: "groq", size: "flagship",
    pricing: { inputPerM: 0.33, outputPerM: 0.71, cachedInputPerM: 0.17, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([2, 2, 2, 2, 2, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
    note: "131K context window.",
  },
  {
    id: "qwen/qwen3.8-27b", preview: true, name: "Qwen3.8 27B (Groq)", providerId: "groq", size: "mid",
    pricing: { inputPerM: 0.8, outputPerM: 4, cachedInputPerM: null, cacheWritePerM: null, batchDiscount: null },
    tiers: t([1, 2, 1, 1, 1, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://console.groq.com/docs/models",
    note: "Preview model. No caching or batch listed.",
  },
  {
    id: "openai/gpt-oss-20b", name: "GPT OSS 20B (Groq)", providerId: "groq", size: "small",
    pricing: { inputPerM: 0.17, outputPerM: 0.36, cachedInputPerM: 0.09, cacheWritePerM: null, batchDiscount: 0.5 },
    tiers: t([1, 2, 1, 1, 1, 0]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    note: "131K context window.",
  },
  // Together AI (hosted open-weight)
  {
    id: "together/kimi-k3.1-pro", name: "Kimi K3.1 Pro (Together)", providerId: "together", size: "flagship",
    pricing: { inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.2, cacheWritePerM: null, batchDiscount: null },
    tiers: t([2, 2, 2, 2, 2, 2]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://www.together.ai/pricing",
  },
  {
    id: "together/glm-5.3", name: "GLM-5.3 (Together)", providerId: "together", size: "mid",
    pricing: { inputPerM: 1.26, outputPerM: 3.96, cachedInputPerM: 0.234, cacheWritePerM: null, batchDiscount: null },
    tiers: t([2, 2, 2, 2, 2, 1]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://www.together.ai/pricing",
  },
  {
    id: "together/qwen3.5-9b", name: "Qwen3.5 9B (Together)", providerId: "together", size: "small",
    pricing: { inputPerM: 0.17, outputPerM: 0.25, cachedInputPerM: null, cacheWritePerM: null, batchDiscount: null },
    tiers: t([1, 1, 1, 0, 1, 0]), minCacheTokens: MIN_CACHE,
    sourceUrl: "https://www.together.ai/pricing",
  },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelInfo | undefined {
  return BY_ID.get(id);
}

export function getProvider(id: string): ProviderInfo | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

export function modelsForProvider(providerId: string): ModelInfo[] {
  return MODELS.filter((m) => m.providerId === providerId);
}
