import Anthropic from "@anthropic-ai/sdk";
import { buildIntakeSystemPrompt, buildIntakeUserMessage } from "./prompt";
import { extractJson, intakeJsonSchema, IntakeValidationError } from "./schema";

export const INTAKE_TIMEOUT_MS = 20_000;
export const INTAKE_MAX_OUTPUT_TOKENS = 2_000;

export interface LlmConfig {
  provider: "anthropic" | "openai-compatible";
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface LlmResult {
  json: unknown;
  inputTokens: number;
  outputTokens: number;
}

export class LlmUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmUnavailableError";
  }
}

export function llmConfigFromEnv(env: Record<string, string | undefined> = process.env): LlmConfig | null {
  const apiKey = env.LLM_API_KEY?.trim();
  if (!apiKey) return null;
  const provider = env.LLM_PROVIDER === "openai-compatible" ? "openai-compatible" : "anthropic";
  return {
    provider,
    apiKey,
    model: env.LLM_MODEL?.trim() || (provider === "anthropic" ? "claude-opus-5-6" : "gpt-6-luna"),
    baseUrl: env.LLM_BASE_URL?.trim() || undefined,
  };
}

/** Calls the configured LLM once and returns parsed (not yet validated) JSON. */
export async function runIntakeLlm(cfg: LlmConfig, description: string): Promise<LlmResult> {
  return cfg.provider === "anthropic" ? callAnthropic(cfg, description) : callOpenAiCompatible(cfg, description);
}

async function callAnthropic(cfg: LlmConfig, description: string): Promise<LlmResult> {
  // No SDK retries: a retry would double spend and latency; the client falls back to the form instead.
  const client = new Anthropic({ apiKey: cfg.apiKey, timeout: INTAKE_TIMEOUT_MS, maxRetries: 0 });
  let response: Anthropic.Message;
  try {
    response = await client.messages.create({
      model: cfg.model,
      max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
      // Extraction is simple: keep thinking (and its token cost) low.
      output_config: { effort: "low", format: { type: "json_schema", schema: intakeJsonSchema as unknown as Record<string, unknown> } },
      system: buildIntakeSystemPrompt(),
      messages: [{ role: "user", content: buildIntakeUserMessage(description) }],
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) throw new LlmUnavailableError("The AI provider is rate limiting us.");
    if (error instanceof Anthropic.AuthenticationError) throw new LlmUnavailableError("The AI key is not valid.");
    if (error instanceof Anthropic.APIConnectionTimeoutError) throw new LlmUnavailableError("The AI took too long to answer.");
    if (error instanceof Anthropic.APIError) throw new LlmUnavailableError(`The AI provider returned an error (${error.status ?? "network"}).`);
    throw error;
  }

  const usage = { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens };
  if (response.stop_reason === "refusal") throw new IntakeValidationError("The AI declined this description.");
  if (response.stop_reason !== "end_turn") {
    throw Object.assign(new IntakeValidationError(`The AI stopped early (${response.stop_reason}).`), { usage });
  }
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return { json: extractJson(text), ...usage };
}

async function callOpenAiCompatible(cfg: LlmConfig, description: string): Promise<LlmResult> {
  const base = (cfg.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `${buildIntakeSystemPrompt()}\n\nJSON schema:\n${JSON.stringify(intakeJsonSchema)}` },
          { role: "user", content: buildIntakeUserMessage(description) },
        ],
      }),
    });
    if (!res.ok) throw new LlmUnavailableError(`The AI provider returned an error (${res.status}).`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    return {
      json: extractJson(text),
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new LlmUnavailableError("The AI took too long to answer.");
    if (error instanceof TypeError) throw new LlmUnavailableError("Could not reach the AI provider.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
