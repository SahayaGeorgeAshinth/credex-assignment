# TokenTrim

**A free LLM cost optimizer by Meterline.** Describe your LLM workload in plain English or in a short form, and TokenTrim shows what you spend today, which cheaper models meet your quality bar for each task, which pricing levers you're missing (caching, batch, routing) and how much you'd save a year. It's built for the engineer or founder who picked one model at launch and hasn't had time to revisit it, and every report gets a shareable link.

**Live app:** https://tokentrim-two-kappa.vercel.app · **Demo video:** [50-second walkthrough](https://github.com/SahayaGeorgeAshinth/credex-assignment/blob/main/docs/demo/tokentrim-demo.mp4) (silent, captioned, recorded from the live site)

## Screenshots

![Landing page with a sample workload and its results](docs/screenshots/home-results.jpg)

![The AI intake filled two workload lines from the brief's example sentence, with estimated values marked in yellow for review](docs/screenshots/ai-intake-review.jpg)

![The generated link preview (Open Graph image) for a shared report](docs/screenshots/share-preview.jpg)

**Lighthouse (PageSpeed Insights, mobile, 23 Dec 2026):** Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100. First Contentful Paint 0.9 s, Largest Contentful Paint 0.9 s, Total Blocking Time 0 ms, Cumulative Layout Shift 0. [Full report](https://pagespeed.web.dev/analysis/https-tokentrim-two-kappa-vercel-app/qbk7tas9m3l27gth1yrubz?form_factor=mobile).

## What it does

1. **Plain-English intake (AI):** "We run a support bot on GPT-4-class models, about 40k chats a month…" becomes structured workload lines. Estimated values are highlighted for review. If the AI is off, over its daily cap or returns bad data, the manual form still works.
2. **Workload form:** 23 current models from OpenAI, Anthropic, Google, Mistral, DeepSeek and two open-weight hosts (Groq, Together), several lines per workload, saved in the browser across reloads.
3. **Deterministic cost engine:** model downgrade by quality tier per task type, routing, prompt caching and batch pricing, applied in a fixed order with no double-counting, plus Meterline's committed-capacity discount shown separately.
4. **Results:** headline numbers, per-line breakdown with a one-sentence reason, top-3 model options per line, a chart of what each lever contributes, honest "already efficient" messaging under $50/month and a Meterline call-to-action over $1,000/month.
5. **Lead capture:** email (plus optional company, role, spend band) stored in Postgres, a transactional email with the report link, per-IP rate limits, input length caps and a hard daily LLM spend cap.
6. **Shareable report:** `/r/:id` with no personal data, plus a generated Open Graph image and Twitter card showing the savings.

## Quick start

Requires Node.js 20+.

```bash
git clone https://github.com/SahayaGeorgeAshinth/credex-assignment.git
cd credex-assignment
npm install
cp .env.example .env.local   # optional: everything has a safe default for local use
npm run dev                  # http://localhost:3000
```

Without any environment variables the app runs with an in-memory store, the AI intake switched off (the form shows a clear message) and email skipped. That's enough to try the calculator.

Other commands: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run docs:pricing` to regenerate `PRICING_SOURCES.md` from the model catalog.

## Environment variables

| Variable | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | Reports, leads, rate limits, spend cap | Any Postgres (Neon, Supabase). Tables are created on first use; `db/schema.sql` has the same SQL. Required in production. |
| `LLM_API_KEY` | AI intake | If unset, the intake is off and the form works alone. |
| `LLM_PROVIDER` | AI intake | `anthropic` (default) or `openai-compatible`. |
| `LLM_MODEL` | AI intake | Default `claude-opus-5-6`; `claude-haiku-5-5` is about 20x cheaper per call. The live site uses `openai/gpt-oss-120b` on Groq with `LLM_PROVIDER=openai-compatible` and `LLM_BASE_URL=https://api.groq.com/openai/v1`. |
| `LLM_BASE_URL` | AI intake | Only for `openai-compatible`, e.g. `https://api.openai.com/v1`. |
| `LLM_INPUT_PRICE_PER_M`, `LLM_OUTPUT_PRICE_PER_M` | Spend cap | Price of the intake model per 1M tokens. Defaults match Claude Opus 5.6 ($4 / $20). |
| `LLM_DAILY_CAP_USD` | Spend cap | Default 2. Clamped to 5 in code. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Report emails | Resend needs a verified sending domain to email anyone other than the account owner. |
| `NEXT_PUBLIC_SITE_URL` | Links in emails and share URLs | e.g. `https://tokentrim.vercel.app`. On Vercel the production URL is used if unset. |
| `IP_HASH_SALT` | Rate limiting | Any long random string. IPs are stored only as salted hashes. |

No secret is used in client code; the LLM key, database URL and email key are read only in server routes.

## Deploy (Vercel + Neon + Resend)

1. Import the GitHub repo in Vercel (framework preset: Next.js, no build settings to change).
2. Add a Postgres database: Vercel's Neon integration sets `DATABASE_URL` for you.
3. Add `LLM_API_KEY` (and `LLM_MODEL` if you want a cheaper model), `RESEND_API_KEY`, `EMAIL_FROM`, `IP_HASH_SALT` and `NEXT_PUBLIC_SITE_URL` in Project Settings → Environment Variables.
4. Deploy. Set a monthly spend limit in the LLM provider's console as a second safety net.

## Decisions

1. **The AI only fills the form; code does the math.** The LLM turns text into fields that the visitor reviews; every cost and recommendation comes from deterministic, tested TypeScript. Results are reproducible, explainable line by line, and the tool works with the AI switched off. The cost is a slightly longer first step for visitors who skip the text box.
2. **Fixed lever order on a running total.** Downgrade, then routing, then caching, then batch, each measured on what's left. This makes double-counting impossible by construction and the savings chart honest, at the cost of attributing interactions to whichever lever comes later (for example, caching savings on a newly chosen model count under caching, not downgrade).
3. **Strict tiers, no preview models, and an opt-in "same provider" switch.** Recommendations only use production models whose tier for that task meets the user's bar, and "must stay frontier" never moves anyone off a top model. This finds fewer savings than an aggressive tool would, but an engineer who manages an LLM budget can act on it. Teams that can't change providers can say so and get same-provider options only.
4. **Calculate in the browser, recalculate on the server.** Results appear instantly with no network call, and the stored report is recomputed server-side so a shared link can't carry numbers someone edited in their browser. The engine is shared code, so both always agree.
5. **Postgres for counters instead of an in-memory limiter.** Serverless instances don't share memory, so an in-memory rate limit or spend cap would be per-instance and easy to exceed. An atomic `update … where usd + cost <= cap` in Postgres makes the $5/day cap hold even under concurrent requests. The cost is one extra database round trip per intake call.
6. **Prices in code, with a test against the docs.** Prices live in `src/data/models.ts`, and a test fails if `PRICING_SOURCES.md` or `MODEL_TIERS.md` disagree with it. A database-backed price table would allow updates without a deploy, but for 23 models, reviewable diffs in git are worth more.

## Known limitations

- Token counts are taken as entered; different providers' tokenizers produce different counts for the same text, which the engine doesn't convert.
- Long-context price tiers (above 100K–272K tokens per request, depending on the provider) aren't modelled.
- Routing uses an assumed share of easy requests per task type, stated in the UI and in ARCHITECTURE.md.
- Prices change. Each report records the date its prices were checked.
- DeepSeek offers only two current API models (V4 Pro and V4.1 Flash), so it has a flagship and a small model but no mid-tier.
- Transactional email needs a Resend key and a verified sending domain. The live app sends from reports@ashinth.in; a self-hosted copy without a key still saves leads and skips the email step.

## Project docs

[ARCHITECTURE.md](ARCHITECTURE.md) · [PROMPTS.md](PROMPTS.md) · [PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) · [TESTS.md](TESTS.md) · [BUILD_LOG.md](BUILD_LOG.md) · [DEVLOG.md](DEVLOG.md) · [RETRO.md](RETRO.md) · [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY.md](LANDING_COPY.md) · [METRICS.md](METRICS.md)
