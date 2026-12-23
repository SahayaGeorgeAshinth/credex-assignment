# ARCHITECTURE.md

## System diagram

```mermaid
flowchart LR
  V[Visitor's browser] -->|plain-English text| I[/POST /api/intake/]
  I --> RL1{Per-IP rate limit}
  RL1 --> CAP{Daily LLM spend cap<br/>atomic reserve in Postgres}
  CAP -->|reserved| LLM[(LLM provider<br/>Groq gpt-oss-120b live,<br/>Anthropic SDK by default)]
  LLM --> Z[Zod validation +<br/>normaliseIntake]
  Z -->|lines + inferred fields| V
  CAP -->|cap hit / error| FB[Fallback message:<br/>use the manual form]
  FB --> V

  V -->|reviewed lines| E[Cost engine<br/>runs in the browser]
  E -->|instant results| V
  V -->|lines| R[/POST /api/report/]
  R --> E2[Same cost engine<br/>re-runs on the server]
  E2 --> DB[(Postgres<br/>reports, leads,<br/>rate_limits, llm_spend)]
  R -->|/r/:id| V

  V -->|email + report id| L[/POST /api/lead/]
  L --> DB
  L --> M[Resend<br/>transactional email]

  S[Anyone with the link] --> P[/r/:id page + OG image/]
  P --> DB
```

## Data flow: plain English to final report

1. **Describe.** The visitor types a description (max 2,000 characters). The form also works without this step.
2. **Extract.** `/api/intake` checks the length and the per-IP limit, reserves the worst-case cost of one call against today's cap, and calls the LLM with a JSON Schema output format. The reply is parsed, validated with Zod, and normalised: unknown model ids are replaced, nulls are filled with per-task defaults, and every guessed field is listed as inferred. Any failure returns a plain message and the visitor carries on with the manual form.
3. **Review.** The extracted lines fill the form. Inferred fields are highlighted as "estimated" until the visitor edits them. Form state is saved to `localStorage` on every change, so a reload keeps everything.
4. **Calculate.** The browser runs the cost engine on the reviewed lines and shows results immediately, with no network round trip.
5. **Save and share.** In the background the browser posts the lines to `/api/report`. The server validates them, **re-runs the engine itself** (it never stores numbers sent by the browser), saves workload and result under a random 12-character id, and returns `/r/:id`.
6. **Capture.** If the visitor leaves an email, `/api/lead` stores it in a separate `leads` table linked to the report and sends the report link through Resend. The public report page reads only the `reports` table, which has no personal data, so email and company can never leak onto it.
7. **Spread.** `/r/:id` renders the same results server-side, with an Open Graph image and Twitter card generated per report showing the annual savings.

## The cost engine

Pure TypeScript in `src/lib/engine/engine.ts`, no I/O, shared by browser and server. For each line:

1. **Baseline:** list price, honouring caching or batching the team already does.
2. **Model downgrade:** among production models whose tier for this task meets the quality requirement (plus the current model), pick the one with the lowest fully-optimised cost. The current model is always a candidate, so we never recommend a more expensive setup.
3. **Routing:** send an assumed share of easy requests to the cheapest model rated at least Basic for the task (see the routing assumption below), keep the rest on the chosen model. Only applied if it lowers the fully-optimised cost.
4. **Caching:** the repeated prefix is billed at the cache-read price on whichever models the traffic now uses, plus one cache write per 5-minute window.
5. **Batch / off-peak:** the deferrable share gets the provider's batch discount on what it now costs, cached tokens included.
6. **Meterline committed capacity:** 20% off list, applied to synchronous spend only, reported separately and not included in "optimised spend".

**Why this order:** the model choice sets the price list every other lever uses, so it goes first. Routing changes which model each request hits, so it must come before the per-token discounts. Caching changes the input cost of each request; batch is a percentage of whatever a request now costs, so it goes last. Each lever's saving is measured as "cost before minus cost after" on the running total, so the four savings add up exactly to current minus optimised, and caching savings are always measured on the new model's prices, never the model being replaced. `tests/engine.test.ts` checks this for every task type and quality level.

**Routing assumption.** Share of requests easy enough for a small model: classification 60%, summarisation 40%, chat 30%, RAG 30%, code 20%, agentic 10%; halved when the user needs frontier quality. These are deliberately conservative guesses at typical traffic mixes, stated in the UI. Routing is often the smallest lever because the downgrade step has usually already moved the line to a cheap model.

## Why this stack

- **Next.js (App Router) + TypeScript.** One project gives a static landing page (good Lighthouse scores), serverless API routes for the LLM key and database (no secrets in the browser), and server rendering for the public report page, which needs real HTML and meta tags for link previews. `next/og` generates the Open Graph image in the same codebase.
- **No UI library or chart library.** The page is one form and one results view. Plain CSS and a CSS bar chart keep the first-load JavaScript around 127 kB, which matters for the mobile Performance target.
- **Zod** validates three untrusted inputs with one tool: form data, API bodies and LLM output.
- **Postgres (Neon or Supabase) via `postgres`.** Rate limits and the spend cap need atomic counters shared across serverless instances, which an in-memory map can't give. Plain SQL with `insert … on conflict` and a conditional `update … returning` does both in one round trip. Tables are created on first use, so setup is just a connection string.
- **Resend over its REST API**, so the app has no email SDK dependency.
- **Anthropic SDK** for the default intake model, per Anthropic's guidance to use the official SDK; an OpenAI-compatible path exists for other providers. The live deployment uses that path with `openai/gpt-oss-120b` on Groq's free tier, so the demo costs nothing to run; the daily cap still applies at Groq's list price.
- **Vitest** for fast unit tests that run in CI without a browser or database.

## Keeping LLM cost and latency bounded

- One LLM call per intake, only when the visitor asks for it. No LLM calls for calculation, results, reports or emails.
- Input capped at 2,000 characters (checked in the browser and on the server); output capped at 2,000 tokens; `effort: "low"`.
- 20-second timeout and no automatic retries.
- Per-IP limit of 10 intake calls an hour (IPs are stored only as salted SHA-256 hashes).
- **Hard daily cap.** Before each call the server atomically reserves the worst-case cost (prompt + max description + max output at the configured price) in the `llm_spend` table with `update … where usd + cost <= cap`. Concurrent requests can't overshoot. After the call, the unused part is refunded. The cap comes from `LLM_DAILY_CAP_USD` (default $2) and is clamped to $5 in code. **When the cap is hit,** the intake endpoint returns a friendly message and the form keeps working without AI until midnight UTC.
- As a second line of defence, the provider account itself should have a monthly spend limit set in its console.

## What I'd change for 10,000 reports a day

10,000 reports a day is about 7 a minute on average, maybe 50 a minute at peak. The engine is microseconds of CPU, so the pressure points are elsewhere:

- **LLM cost:** if even 30% of visitors use the intake, that's 3,000 calls a day. At about $0.02 a call on Opus that's $60 a day, far over the cap. I'd switch the default to a small model (Haiku 5.5 is about $0.001 a call), cache identical descriptions by hash, and raise the cap deliberately with a per-day budget alert.
- **Database connections:** serverless functions each open connections. I'd use Neon's pooled connection string (or PgBouncer) and keep the pool at 1–3 per function.
- **Rate limiting:** move counters to Redis (Upstash) so the hot path doesn't touch Postgres, and add a bot check (Cloudflare Turnstile) on the intake and lead forms.
- **Report pages and OG images:** reports never change once created, so cache `/r/:id` and its image at the CDN with long `s-maxage`. Most traffic to a viral report would then never reach the database.
- **Pricing updates:** prices live in code today. At this scale I'd move them to a table with a version per report, so old reports keep the prices they were calculated with, and add a weekly job that diffs provider pages and opens a pull request when something changes.
- **Observability:** structured logs per request, a dashboard for intake success rate, cap usage and lead conversion, and alerts when intake failures spike.
- **Data retention:** a scheduled job to delete reports with no lead after 12 months.
