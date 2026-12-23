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
