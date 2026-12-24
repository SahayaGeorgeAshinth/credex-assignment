# DEVLOG.md

A technical log of how TokenTrim was built, in the order the work happened, taken from the git history (times in IST). BUILD_LOG.md is the daily log in the format the brief asks for; this file is the commit-level detail behind it. Most of the code was written by Claude, an AI coding agent, as BUILD_LOG.md and RETRO.md explain.

## 2026-12-19 to 2026-12-22: before the build

No code. Customer conversations with P (19 Dec, 13 min) and D (21 Dec, 7 min); see CUSTOMER_CONVERSATIONS.md.

## 2026-12-23, morning: core app (10:20 to 10:38)

- **Scaffold:** Next.js App Router, TypeScript strict, ESLint, Vitest (`720e466`).
- **Cost engine:** a model catalog with official list prices for 23 models from 7 providers, and a deterministic engine that applies levers in a fixed order (model switch, routing, caching, batch) on a running total so nothing is counted twice (`cf104b5`), with tests for pricing, no double counting, quality tiers and verdicts (`569bf09`).
- **AI intake:** the plain-English description is sent to an LLM with a JSON Schema for structured output, and the reply is validated with Zod before it reaches the form; on any failure the manual form still works (`2213a8e`).
- **Server:** Postgres store (Neon), per-IP rate limits on hashed IPs, and an atomic daily LLM spend cap (`3f74113`); intake, report and lead endpoints that return clear fallback messages (`0dba4ad`); tests for LLM output handling, the spend cap and rate limits (`84efd90`).
- **UI:** workload form saved in the browser, AI intake review with estimated values marked, results page with the lever chart and per-line breakdown (`1c36813`).
- **CI:** lint, type-check, tests and build on every push to main (`9a433eb`).
- **Docs:** PRICING_SOURCES.md and MODEL_TIERS.md, with a test that keeps them in sync with the engine (`0c50ee9`); PROMPTS.md, ARCHITECTURE.md, README.md, TESTS.md (`aeb9408`, `9b6fb22`); first drafts of the entrepreneurial files and of BUILD_LOG.md and RETRO.md for George to complete (`33df863`, `e15f23b`, `bdd8347`).
- **First CI failure:** `tsc` rejected test fixtures typed as `NodeJS.ProcessEnv`; fixed by typing the env helpers as plain records (`3e1ca17`).

## 2026-12-23, afternoon: deploy and live testing (11:16 to 14:23)

- Deployed on Vercel from GitHub, with a free Neon database and the AI intake on Groq (gpt-oss-120b).
- Fixed "(preview)" showing twice for one model in the picker (`3e52573`).
- README gained the live URL, screenshots and Lighthouse scores (100 on all four, mobile) (`41ce58c`, `2c7f736`).
- **Live intake bugs:** testing the deployed intake found that the model marked numbers the user typed ("200k tickets") as estimates, and that an "ignore previous instructions" line could make it swap the user's model. Both are now checked in code, not only in the prompt, with tests (29 in total) (`8f029c5`), and the findings are written up in PROMPTS.md (`4113029`).
- GTM, unit economics and metrics brought within the brief's word limits (`dd1c546`).

## 2026-12-24: answers, fixes, email (11:13 to 16:06)

- Customer conversations, build log days 1 to 6 and retro filled in from George's answers (`7876bb0`, `6ec98ec`, `26b0602`, `2f50b11`, `fbffe62`, `73dbeca`, `eae1d9d`, `31ca25e`, `1cedcbc`), and claims George didn't make taken out (`d9964d0`, `10f16f3`).
- **UI fix:** an already-efficient line showed an arrow from a model to itself, and the share text said a team "could save $0.00/month"; it now says the line stays on its model and words zero-savings shares honestly (`dd1b74e`).
- Added a 50-second captioned demo video recorded from the live site (`1d36c37`) and removed draft notes from the submission files (`dfec0f5`).
- **Report email:** ashinth.in verified in Resend, the sender and API key added in Vercel, and a test report email from the live site reached the inbox with a working link (`14f1261`, `1ea3ea8`).

## Known gaps

- Commits fall on two calendar days (23 and 24 Dec), not the five the brief checks for. The history is left as it happened.
