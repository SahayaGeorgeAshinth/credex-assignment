import { z } from "zod";
import { getStore } from "@/lib/server/store";
import { checkRateLimit, clientIp, dailyCapUsd, estimateTokens, hashIp, spendPricesFromEnv, withSpendCap } from "@/lib/server/guards";
import { json, readJson } from "@/lib/server/http";
import { INTAKE_MAX_OUTPUT_TOKENS, llmConfigFromEnv, LlmUnavailableError, runIntakeLlm } from "@/lib/intake/llm";
import { buildIntakeSystemPrompt } from "@/lib/intake/prompt";
import { IntakeValidationError, MAX_DESCRIPTION_CHARS, normaliseIntake } from "@/lib/intake/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ description: z.string().trim().min(10).max(MAX_DESCRIPTION_CHARS) });

function fallback(status: number, reason: string, message: string, headers: Record<string, string> = {}) {
  return json({ ok: false, fallback: true, reason, message }, status, headers);
}

export async function POST(req: Request) {
  const cfg = llmConfigFromEnv();
  if (!cfg) return fallback(503, "disabled", "The AI helper is switched off right now. Please fill in the form below.");

  const body = await readJson(req, 8_000);
  if (!body.ok) return fallback(body.status, "invalid", body.message);
  const parsed = bodySchema.safeParse(body.data);
  if (!parsed.success) {
    return fallback(400, "invalid", `Please describe your workload in 10 to ${MAX_DESCRIPTION_CHARS} characters.`);
  }

  let store;
  try {
    store = getStore();
    const limit = await checkRateLimit(store, "intake", hashIp(clientIp(req.headers)));
    if (!limit.allowed) {
      return fallback(429, "rate_limited", "You've used the AI helper a lot this hour. The form below works without it.", {
        "retry-after": String(limit.retryAfterSec),
      });
    }
  } catch {
    return fallback(503, "unavailable", "The AI helper is unavailable right now. Please fill in the form below.");
  }

  const description = parsed.data.description;
  try {
    const result = await withSpendCap(
      store,
      {
        capUsd: dailyCapUsd(),
        prices: spendPricesFromEnv(),
        worstInputTokens: estimateTokens(buildIntakeSystemPrompt()) + estimateTokens(description) + 50,
        worstOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
      },
      () => runIntakeLlm(cfg, description),
    );
    if (!result.ok) {
      return fallback(503, "daily_cap", "The AI helper has reached today's usage limit. The form below works the same, it just takes a minute longer.");
    }
    const intake = normaliseIntake(result.value.json, undefined, description);
    return json({ ok: true, ...intake });
  } catch (error) {
    if (error instanceof IntakeValidationError) {
      return fallback(422, "invalid_output", "The AI couldn't turn that into a clear workload. Please check the form below, or try describing it differently.");
    }
    if (error instanceof LlmUnavailableError) {
      return fallback(503, "llm_error", `${error.message} Please fill in the form below.`);
    }
    console.error("intake failed", error);
    return fallback(500, "error", "Something went wrong with the AI helper. Please fill in the form below.");
  }
}
