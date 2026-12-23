# PRICING_SOURCES.md

Every price the cost engine uses, with the official page it came from and the date it was checked. All prices are USD per 1M tokens, standard (pay-as-you-go) tier, prompts under each provider's long-context threshold.

The list below is generated from `src/data/models.ts` with `npm run docs:pricing`, and `tests/docs.test.ts` fails CI if any catalog price is missing from this file. So the engine and this file can't drift apart.

## How prices are applied

- **Current cost** uses the uncached input and output list price. If the user ticks "we already use prompt caching" or "we already batch", the baseline includes those discounts so we don't claim savings they already have.
- **Caching:** the repeated prefix is billed at the cache-read price, plus one cache write per 5-minute window that has traffic (8,640 windows a month), at the write price where the provider charges a write premium (OpenAI, Anthropic) or the normal input price where it doesn't. Prefixes under 1,024 tokens (64 for DeepSeek) are not cached, matching provider minimums. Gemini's explicit-cache storage fee is not modelled; we assume implicit caching, which has no storage fee.
- **Batch:** 50% off input and output for the share of requests that can wait 24 hours, on providers with a batch API. For DeepSeek, which has no batch API, the same lever means running deferrable traffic in its off-peak window at 50% off.
- **Meterline committed capacity:** assumed flat 20% off list price, applied only to synchronous (non-batch) spend, because batch rates are already discounted and we assume the two don't stack.

## Judgment calls

- **Gemini 3.8 Flash:** Google lists a promotional $0.75 / $3.75 that ends 31 Dec 2026. Since the tool launches after that, the engine uses the list price from 1 Jan 2027: $1.50 / $7.50, cached $0.15.
- **Mistral Large 4:** the marketing page FAQ says $0.50 / $1.50, while the docs rate card and the model page say $0.70 / $2.10. We use the rate card (the higher, more conservative figure).
- **DeepSeek:** we use the peak-hour list price. Teams that already run mostly off-peak pay less today, so their savings here are overstated; the off-peak rate is $0.66 / $1.98 (V4 Pro) and $0.15 / $0.60 (V4.1 Flash).
- **Groq:** groq.com/pricing renders its table with JavaScript, so prices come from Groq's own model docs pages (console.groq.com), which list the same per-token rates. Llama 3.1 8B and 3.3 70B show "contact sales" and are left out.
- **Together AI:** the pricing page shows model names, not API ids, so the ids in the catalog are descriptive (`together/...`). Its batch discount wasn't stated as a figure, so we apply none.
- **Long-context tiers** (OpenAI above 272K tokens, Haiku 5.5 above 100K, Gemini 3.1 Pro above 200K) are not modelled; the form's typical inputs are far below them. They are noted next to each model below.
- **Tokenizers differ:** Anthropic's current tokenizer produces roughly 30% more tokens for the same English text than its older one, per Anthropic's docs. The engine compares per-token prices with the token counts the user enters and does not convert between tokenizers. This is listed in the README as a known limitation.

## How these pages were read

Checked on 2026-12-23. The Anthropic page was read live. The other providers' pages were read through a fetch tool that served recent stored copies of the same official URLs (OpenAI, Mistral, DeepSeek, Groq and Together copies dated 22–23 Dec 2026; the newest Gemini copy was dated 1 Nov 2026, with prices marked "starting Dec 1, 2026").

# Prices

## OpenAI

- GPT-6.3 Astra (`gpt-6.3-astra`): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
- GPT-6 Luna (`gpt-6-luna`): input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-23

## Anthropic

- Claude Fable 5.2 (`claude-fable-5-2`): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- Claude Opus 5.6 (`claude-opus-5-6`): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write $5 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- Claude Sonnet 5.6 (`claude-sonnet-5-6`): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Note: Prompts over 100K tokens cost more ($0.50 in / $2.50 out).

## Google Gemini

- Gemini 4 Argon (`gemini-4-argon`): input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $4 (no write premium) / read $0.2 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- Gemini 3.1 Pro (preview) (`gemini-3.1-pro-preview`): input $2 / output $12 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $2 (no write premium) / read $0.2 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Note: Preview model. Prompts over 200K tokens cost more ($4 in / $18 out).
- Gemini 3.8 Flash (`gemini-3.8-flash`): input $1.5 / output $7.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $1.5 (no write premium) / read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Note: Uses the list price from 1 Jan 2027. The promotional $0.75 / $3.75 ends 31 Dec 2026.
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching: write $0.3 (no write premium) / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23

## Mistral

- Mistral Large 4 (`mistral-large-4-0`): input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Prompt caching: write $0.7 (no write premium) / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
- Mistral 5 Flash (`mistral-5-flash`): input $0.21 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Prompt caching: write $0.21 (no write premium) / read $0.025 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Note: Public preview.
- Mistral 5 Nano (`mistral-5-nano`): input $0.105 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Prompt caching: write $0.105 (no write premium) / read $0.0125 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Batch: 50% off input and output — https://docs.mistral.ai/inference/pricing — checked 2026-12-23
  - Note: Public preview.

## DeepSeek

- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Prompt caching: write $1.32 (no write premium) / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Off-peak (used as the batch lever): 50% off input and output — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Note: Peak-hour list price. Deferrable traffic can run off-peak at 50% off.
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Prompt caching: write $0.3 (no write premium) / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Off-peak (used as the batch lever): 50% off input and output — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Note: Peak-hour list price. Deferrable traffic can run off-peak at 50% off.

## Groq (open-weight)

- GPT OSS 120B (Groq) (`openai/gpt-oss-120b`): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-23
  - Prompt caching: write $0.33 (no write premium) / read $0.17 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-23
  - Batch: 50% off input and output — https://console.groq.com/docs/models — checked 2026-12-23
  - Note: 131K context window.
- Qwen3.8 27B (Groq) (`qwen/qwen3.8-27b`): input $0.8 / output $4 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-23
  - Prompt caching: not offered for this model — https://console.groq.com/docs/models — checked 2026-12-23
  - Batch: no discount used (not listed for this model) — https://console.groq.com/docs/models — checked 2026-12-23
  - Note: Preview model. No caching or batch listed.
- GPT OSS 20B (Groq) (`openai/gpt-oss-20b`): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-23
  - Prompt caching: write $0.17 (no write premium) / read $0.09 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-23
  - Batch: 50% off input and output — https://console.groq.com/docs/models — checked 2026-12-23
  - Note: 131K context window.

## Together AI (open-weight)

- Kimi K3.1 Pro (Together) (`together/kimi-k3.1-pro`): input $2 / output $10 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-23
  - Prompt caching: write $2 (no write premium) / read $0.2 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-23
  - Batch: no discount used (not listed for this model) — https://www.together.ai/pricing — checked 2026-12-23
- GLM-5.3 (Together) (`together/glm-5.3`): input $1.26 / output $3.96 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-23
  - Prompt caching: write $1.26 (no write premium) / read $0.234 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-23
  - Batch: no discount used (not listed for this model) — https://www.together.ai/pricing — checked 2026-12-23
- Qwen3.5 9B (Together) (`together/qwen3.5-9b`): input $0.17 / output $0.25 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-23
  - Prompt caching: not offered for this model — https://www.together.ai/pricing — checked 2026-12-23
  - Batch: no discount used (not listed for this model) — https://www.together.ai/pricing — checked 2026-12-23

