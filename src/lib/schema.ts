import { z } from "zod";
import { MODELS } from "@/data/models";
import { QUALITY_LEVELS, TASK_TYPES } from "@/lib/engine/types";

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

export const MAX_LINES = 10;

/** Validation for a workload line coming from the form or the API. */
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().max(80).default(""),
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().finite().min(0).max(10_000_000_000),
  avgInputTokens: z.number().finite().min(0).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(200_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_LEVELS),
  cachedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
  alreadyCaching: z.boolean().optional(),
  alreadyBatching: z.boolean().optional(),
  sameProviderOnly: z.boolean().optional(),
});

export const workloadSchema = z.array(workloadLineSchema).min(1).max(MAX_LINES);

export const SPEND_BANDS = ["<1k", "1k-10k", "10k-50k", "50k+"] as const;
export const LEAD_INTENTS = ["report", "call", "price_alert"] as const;

export const leadSchema = z.object({
  reportId: z.string().regex(/^[A-Za-z0-9]{10,16}$/),
  email: z.string().trim().toLowerCase().email().max(254),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  spendBand: z.enum(SPEND_BANDS).optional().or(z.literal("")),
  intent: z.enum(LEAD_INTENTS).default("report"),
  /** Honeypot: real users never fill this hidden field. */
  website: z.string().max(0).optional().or(z.literal("")),
});
export type LeadInput = z.infer<typeof leadSchema>;
