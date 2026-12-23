# MODEL_TIERS.md

How TokenTrim decides which models are good enough for a task. The engine only recommends a model whose tier for the line's task type meets the user's quality requirement. The tiers live in `src/data/models.ts` (`tiers`), and `tests/docs.test.ts` checks that every model in the catalog appears in this file.

## Tier definitions

| Tier | Meaning | Used for quality requirement |
|---|---|---|
| 3 · Frontier | Top of public leaderboards or the provider's own flagship for hard reasoning, coding and agentic work | "Must stay frontier" |
| 2 · Good | Clearly capable for the task in public benchmarks or provider docs; a reasonable production choice | "Good enough is fine" |
| 1 · Basic | Fine for simple, well-specified requests of this type (short classification, templated replies, easy routing targets) | "Cheapest that works" |
| 0 · Not recommended | No evidence it handles this task type reliably | Never recommended |

Two extra rules sit on top of the tiers:
- **Preview models** (Gemini 3.1 Pro preview, Mistral 5 Flash, Mistral 5 Nano, Qwen3.8 27B) can be a user's current model but are never recommended, because preview models can change or disappear.
- **"Only suggest models from my current provider"** restricts recommendations and routing targets to the same provider.

## Tiers by task type

Columns: Chat · Classification/extraction · Summarisation · Code · RAG/Q&A · Agentic.

| Model | Chat | Class. | Summ. | Code | RAG | Agentic |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra (OpenAI) | 3 | 3 | 3 | 3 | 3 | 3 |
| GPT-6.2 Sol (OpenAI) | 3 | 3 | 3 | 2 | 3 | 2 |
| GPT-6.1 Terra (OpenAI) | 2 | 2 | 2 | 1 | 2 | 1 |
| GPT-6 Luna (OpenAI) | 1 | 2 | 2 | 1 | 1 | 1 |
| Claude Fable 5.2 (Anthropic) | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Opus 5.6 (Anthropic) | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Sonnet 5.6 (Anthropic) | 3 | 3 | 3 | 3 | 3 | 2 |
| Claude Haiku 5.5 (Anthropic) | 1 | 2 | 2 | 1 | 2 | 1 |
| Gemini 4 Argon (Google) | 3 | 3 | 3 | 3 | 3 | 3 |
| Gemini 3.1 Pro preview (Google) | 2 | 2 | 2 | 2 | 2 | 2 |
| Gemini 3.8 Flash (Google) | 2 | 2 | 2 | 2 | 2 | 1 |
| Gemini 3.5 Flash-Lite (Google) | 1 | 2 | 2 | 1 | 1 | 0 |
| Mistral Large 4 (Mistral) | 2 | 2 | 2 | 1 | 2 | 1 |
| Mistral 5 Flash (Mistral, preview) | 2 | 2 | 2 | 2 | 2 | 2 |
| Mistral 5 Nano (Mistral, preview) | 1 | 2 | 2 | 1 | 1 | 1 |
| DeepSeek V4 Pro (DeepSeek) | 2 | 2 | 2 | 2 | 2 | 2 |
| DeepSeek V4.1 Flash (DeepSeek) | 2 | 2 | 2 | 2 | 2 | 1 |
| GPT OSS 120B (Groq, open-weight) | 2 | 2 | 2 | 2 | 2 | 1 |
| Qwen3.8 27B (Groq, open-weight, preview) | 1 | 2 | 1 | 1 | 1 | 1 |
| GPT OSS 20B (Groq, open-weight) | 1 | 2 | 1 | 1 | 1 | 0 |
| Kimi K3.1 Pro (Together, open-weight) | 2 | 2 | 2 | 2 | 2 | 2 |
| GLM-5.3 (Together, open-weight) | 2 | 2 | 2 | 2 | 2 | 1 |
| Qwen3.5 9B (Together, open-weight) | 1 | 1 | 1 | 0 | 1 | 0 |

## Sources for each placement

Benchmarks: Artificial Analysis Intelligence Index v5.1 (https://artificialanalysis.ai/models), Arena Agent Arena index (https://arena.ai/leaderboard), SWE-bench Verified figures as published on provider model pages, and providers' own model documentation. Read on 2026-12-23.

- **GPT-6.3 Astra:** AA Intelligence Index 61 (max setting); Arena Agent Arena #2 (1394). OpenAI calls it its "flagship model for your hardest projects" (https://developers.openai.com/api/docs/models). Frontier everywhere.
- **GPT-6.2 Sol:** OpenAI docs: "go-to model for everyday work… balance intelligence and cost" (https://developers.openai.com/api/docs/models). Frontier for everyday text tasks; Good for code and agentic, where we have no benchmark placing it with Astra.
- **GPT-6.1 Terra:** OpenAI docs describe it as fast and efficient for writing and visual reasoning (same URL). Good for text tasks, Basic for code and agentic.
- **GPT-6 Luna:** OpenAI docs: "most efficient model for focused, high-volume tasks" (same URL). Good for classification and summarisation, Basic elsewhere.
- **Claude Fable 5.2:** AA Intelligence Index 62; Anthropic: for "demanding reasoning and long-horizon agentic work" (https://platform.claude.com/docs/en/about-claude/models/overview). Frontier everywhere.
- **Claude Opus 5.6:** AA Intelligence Index 65 (max) / 61 (high); Anthropic's recommended default "for most workloads" (same URL). Frontier everywhere.
- **Claude Sonnet 5.6:** Arena Agent Arena #4 (1346). Frontier for text and code; Good for agentic, a step behind the flagships in the same index.
- **Claude Haiku 5.5:** Anthropic: for "high-volume, latency-sensitive tasks such as classification, extraction, and routing" (same URL). Good for classification, summarisation and RAG answers; Basic for open chat, code and agentic.
- **Gemini 4 Argon:** Google's current flagship, GA 13 Oct 2026, for "complex coding, agentic, math, and science" (https://ai.google.dev/gemini-api/docs/changelog). Frontier everywhere.
- **Gemini 3.1 Pro preview:** previous-generation Pro, still in preview (https://ai.google.dev/gemini-api/docs/pricing). Good everywhere; never recommended because it's a preview.
- **Gemini 3.8 Flash:** Google: "our most intelligent Flash model" (https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash). Good except agentic.
- **Gemini 3.5 Flash-Lite:** Google: "fastest, most cost-effective… for high-throughput execution" (https://ai.google.dev/gemini-api/docs/models). Good for classification and summarisation; not recommended for agentic.
- **Mistral Large 4:** Mistral's own December 2026 evals put it at 27.6% on hard agentic tasks versus 72.1% for Mistral 5 Flash (https://mistral.ai/news/mistral-5/). Good for text tasks, Basic for code and agentic.
- **Mistral 5 Flash:** AA Intelligence Index 37 on the AA page (40.4 in Mistral's own chart) (https://mistral.ai/news/mistral-5/). Good everywhere.
- **Mistral 5 Nano:** AA Intelligence Index 35.6 in Mistral's chart (same URL). Good for classification and summarisation.
- **DeepSeek V4 Pro:** DeepSeek's flagship (https://api-docs.deepseek.com/quick_start/pricing); not yet listed on AA. Good everywhere (see judgment notes).
- **DeepSeek V4.1 Flash:** AA Intelligence Index 38 (https://artificialanalysis.ai/models). Good except agentic.
- **GPT OSS 120B:** SWE-bench Verified 62.4%, MMLU 90.0% (https://console.groq.com/docs/model/openai/gpt-oss-120b). Good except agentic (131K context limits long agent runs).
- **Qwen3.8 27B:** preview on Groq with no published benchmark there (https://console.groq.com/docs/models). Good for classification only.
- **GPT OSS 20B:** SWE-bench Verified 60.7%, MMLU 85.3% (https://console.groq.com/docs/model/openai/gpt-oss-20b). Good for classification, Basic for the rest.
- **Kimi K3.1 Pro:** AA Intelligence Index 43 (https://artificialanalysis.ai/models). Good everywhere.
- **GLM-5.3:** listed on Together (https://www.together.ai/pricing), not on AA. Good except agentic (judgment).
- **Qwen3.5 9B:** small 9B model on Together (same URL). Basic for simple text tasks; not recommended for code or agentic.

## Where I had to use judgment

- **Few task-specific benchmarks exist for the newest models.** Most placements rest on a general index (AA) or the provider's own description of the model's purpose. Where a provider says a model is meant for classification and extraction (Haiku 5.5, Luna, Flash-Lite), I placed it one tier higher for those tasks than its general score suggests.
- **"Frontier" is held to the models that top the indexes:** Astra, Fable 5.2, Opus 5.6, Argon, plus Sonnet 5.6 and Sol on everyday text tasks. This is deliberately strict, because a user who picks "must stay frontier" should never be moved off a top model.
- **DeepSeek has only two current API models.** Its pricing page lists V4 Pro and V4.1 Flash, so the catalog has DeepSeek's flagship and smallest model and no mid-tier.
- **DeepSeek V4 Pro and GLM-5.3 have no AA score yet.** I placed them at Good, the same as models of similar size and price, rather than leaving them out.
- **Open-weight models served on Groq have a 131K context window,** so they are capped at Basic for agentic work, where long contexts are common.
- **Mistral's names no longer match capability:** by Mistral's own evals, the cheaper Mistral 5 Flash outperforms Mistral Large 4. The tiers follow the evidence, not the name.
- **Tiers are per task, not per model.** A model can be Good for classification and Basic for code. The engine always checks the tier for the line's task type.
