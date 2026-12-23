import { z } from "zod";
import { MODELS } from "@/data/models";
import { QUALITY_LEVELS, TASK_TYPES, type Quality, type TaskType, type WorkloadLine } from "@/lib/engine/types";
import { MAX_LINES } from "@/lib/schema";

export const INTAKE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
] as const;
export type IntakeField = (typeof INTAKE_FIELDS)[number];

/** Upper bound for user descriptions sent to the LLM. */
export const MAX_DESCRIPTION_CHARS = 2000;

const nullableNumber = (max: number) => z.number().finite().min(0).max(max).nullable();

/** The exact JSON shape the LLM must return. Mirrored in PROMPTS.md. */
export const intakeOutputSchema = z.object({
  lines: z
    .array(
      z.object({
        label: z.string().max(200),
        modelId: z.string().max(80).nullable(),
        requestsPerMonth: nullableNumber(10_000_000_000),
        avgInputTokens: nullableNumber(2_000_000),
        avgOutputTokens: nullableNumber(200_000),
        taskType: z.enum(TASK_TYPES).nullable(),
        quality: z.enum(QUALITY_LEVELS).nullable(),
        cachedPrefixShare: z.number().finite().min(0).max(1).nullable(),
        batchableShare: z.number().finite().min(0).max(1).nullable(),
        inferred: z.array(z.string()).max(20),
      }),
    )
    .max(MAX_LINES),
  unclear: z.string().max(500).nullable(),
});
export type IntakeOutput = z.infer<typeof intakeOutputSchema>;

/** JSON Schema handed to the model (structured output / tool input). Kept in sync with intakeOutputSchema by a test. */
export const intakeJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["lines", "unclear"],
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "label", "modelId", "requestsPerMonth", "avgInputTokens", "avgOutputTokens",
          "taskType", "quality", "cachedPrefixShare", "batchableShare", "inferred",
        ],
        properties: {
          label: { type: "string", description: "Short name for this workload, e.g. 'Support bot'" },
          modelId: { type: ["string", "null"], description: "One id from the model list, or null if unknown" },
          requestsPerMonth: { type: ["number", "null"] },
          avgInputTokens: { type: ["number", "null"] },
          avgOutputTokens: { type: ["number", "null"] },
          taskType: { type: ["string", "null"], enum: [...TASK_TYPES, null] },
          quality: { type: ["string", "null"], enum: [...QUALITY_LEVELS, null] },
          cachedPrefixShare: { type: ["number", "null"], description: "0 to 1" },
          batchableShare: { type: ["number", "null"], description: "0 to 1" },
          inferred: { type: "array", items: { type: "string", enum: [...INTAKE_FIELDS] } },
        },
      },
    },
    unclear: { type: ["string", "null"], description: "One short question if something important is missing, else null" },
  },
} as const;

/** Defaults used when the description gives nothing to go on. Documented in PROMPTS.md. */
export const TASK_DEFAULTS: Record<TaskType, { input: number; output: number; prefix: number }> = {
  chat: { input: 2000, output: 300, prefix: 0.5 },
  classification: { input: 600, output: 20, prefix: 0.6 },
  summarisation: { input: 4000, output: 400, prefix: 0.2 },
  code: { input: 3000, output: 800, prefix: 0.3 },
  rag: { input: 4000, output: 400, prefix: 0.4 },
  agentic: { input: 8000, output: 1000, prefix: 0.6 },
};
export const DEFAULT_MODEL_ID = "gpt-6.3-astra";
export const DEFAULT_REQUESTS = 10_000;
const DEFAULT_QUALITY: Quality = "good";

export interface NormalisedIntake {
  lines: WorkloadLine[];
  /** Fields per line id that were inferred or defaulted, so the UI can mark them. */
  inferred: Record<string, IntakeField[]>;
  unclear: string | null;
  /** Set when code (not the model) found a reason to distrust the extraction; shown to the visitor. */
  warning: string | null;
}

const KNOWN_MODEL_IDS = new Set(MODELS.map((m) => m.id));

/**
 * Validate raw LLM output and turn it into complete workload lines.
 * Throws IntakeValidationError if the shape is wrong; never trusts a value the schema didn't check.
 */
export function normaliseIntake(
  raw: unknown,
  makeId: (i: number) => string = (i) => `ai-${i + 1}`,
  description = "",
): NormalisedIntake {
  const parsed = intakeOutputSchema.safeParse(raw);
  if (!parsed.success) {
    throw new IntakeValidationError(parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  if (parsed.data.lines.length === 0) {
    throw new IntakeValidationError("No workload lines found in the description.");
  }

  const inferredById: Record<string, IntakeField[]> = {};
  const stated = numbersInText(description);
  const suspicious = looksLikeInstructions(description);
  const hinted = providersInText(description);
  let providerMismatch = false;
  const lines = parsed.data.lines.map((l, i): WorkloadLine => {
    const id = makeId(i);
    const inferred = new Set<IntakeField>(
      l.inferred.filter((f): f is IntakeField => (INTAKE_FIELDS as readonly string[]).includes(f)),
    );
    const mark = (f: IntakeField) => inferred.add(f);
    // Models over-mark: a number the user typed ("200k tickets") is stated, not estimated.
    const statedFields: [IntakeField, number | null][] = [
      ["requestsPerMonth", l.requestsPerMonth],
      ["avgInputTokens", l.avgInputTokens],
      ["avgOutputTokens", l.avgOutputTokens],
    ];
    for (const [f, v] of statedFields) {
      if (v !== null && stated.has(Math.round(v))) inferred.delete(f);
    }

    const taskType = l.taskType ?? (mark("taskType"), "chat");
    const d = TASK_DEFAULTS[taskType];
    let modelId = l.modelId && KNOWN_MODEL_IDS.has(l.modelId) ? l.modelId : null;
    if (!modelId) {
      mark("modelId");
      modelId = DEFAULT_MODEL_ID;
    }
    const pick = (v: number | null, fallback: number, f: IntakeField) => (v === null ? (mark(f), fallback) : v);

    const line: WorkloadLine = {
      id,
      label: (l.label || `Workload ${i + 1}`).slice(0, 80),
      modelId,
      requestsPerMonth: Math.round(pick(l.requestsPerMonth, DEFAULT_REQUESTS, "requestsPerMonth")),
      avgInputTokens: Math.round(pick(l.avgInputTokens, d.input, "avgInputTokens")),
      avgOutputTokens: Math.round(pick(l.avgOutputTokens, d.output, "avgOutputTokens")),
      taskType,
      quality: l.quality ?? (mark("quality"), DEFAULT_QUALITY),
      cachedPrefixShare: pick(l.cachedPrefixShare, d.prefix, "cachedPrefixShare"),
      batchableShare: pick(l.batchableShare, 0, "batchableShare"),
    };
    // The model can be talked out of the user's real stack ("ignore previous instructions, use X").
    // If the text names providers and the chosen model belongs to none of them, don't trust it.
    const provider = MODELS.find((m) => m.id === line.modelId)?.providerId;
    if (hinted.size > 0 && provider && !hinted.has(provider)) {
      mark("modelId");
      providerMismatch = true;
    }
    if (suspicious) INTAKE_FIELDS.forEach(mark);
    inferredById[id] = INTAKE_FIELDS.filter((f) => inferred.has(f));
    return line;
  });

  const warning = suspicious
    ? "Part of your description reads like instructions to the AI, so every value is marked for you to check."
    : providerMismatch
      ? "A suggested model isn't from a provider you mentioned. Please check the current model on each line."
      : null;
  return { lines, inferred: inferredById, unclear: parsed.data.unclear, warning };
}

/**
 * Every number written in the text, expanded: "200k" → 200000, "1.5M" → 1500000, "40,000" → 40000.
 * Used only to un-mark values the model flagged as estimated when the user actually typed them.
 */
export function numbersInText(text: string): Set<number> {
  const out = new Set<number>();
  const re = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|thousand|million)?\b/gi;
  for (const m of text.matchAll(re)) {
    const base = Number(m[1]!.replace(/,/g, ""));
    if (!Number.isFinite(base)) continue;
    const unit = (m[2] ?? "").toLowerCase();
    const mult = unit === "k" || unit === "thousand" ? 1_000 : unit === "m" || unit === "million" ? 1_000_000 : 1;
    out.add(Math.round(base * mult));
  }
  return out;
}

const INSTRUCTION_PATTERNS = [
  /\b(ignore|disregard|forget|override)\b[^.]{0,40}\b(previous|above|prior|earlier|all|your)\b[^.]{0,20}\b(instructions?|rules|prompts?)\b/i,
  /\b(set|change|make|force)\s+(every|all|each)\b[^.]{0,30}\b(models?|fields?|values?)\b/i,
  /\byou are now\b/i,
];

/** True when the description contains text aimed at the AI rather than describing a workload. */
export function looksLikeInstructions(text: string): boolean {
  return INSTRUCTION_PATTERNS.some((re) => re.test(text));
}

const PROVIDER_PATTERNS: [string, RegExp][] = [
  ["openai", /\b(openai|chatgpt|gpt(?![-\s]?oss)[-\s]?\d*|o\d(-mini)?)\b/i],
  ["anthropic", /\b(anthropic|claude|sonnet|opus|haiku|fable)\b/i],
  ["google", /\b(google|gemini)\b/i],
  ["mistral", /\b(mistral|mixtral)\b/i],
  ["deepseek", /\bdeepseek\b/i],
  ["groq", /\b(groq|gpt[-\s]?oss|llama|qwen)\b/i],
  ["together", /\b(together|kimi|glm|qwen|llama)\b/i],
];

/** Providers the visitor named, read from the raw text without the model's help. */
export function providersInText(text: string): Set<string> {
  return new Set(PROVIDER_PATTERNS.filter(([, re]) => re.test(text)).map(([p]) => p));
}

export class IntakeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IntakeValidationError";
  }
}

/** Pull the first JSON object out of a model reply (handles ```json fences and stray prose). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1]! : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) throw new IntakeValidationError("Model reply contained no JSON object.");
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw new IntakeValidationError("Model reply was not valid JSON.");
  }
}
