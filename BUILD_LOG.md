# BUILD_LOG.md

> Draft for George to review and rewrite in his own words. Entries record only what actually happened; fields in _[brackets]_ are George's to fill. The brief arrived on 19 Dec 2026 (Internshala) and is due 24 Dec 2026, 11:59 PM IST. Commit times in git are UTC (IST is UTC+5:30).

## Day 1 — 2026-12-19
**Hours worked:** 0.2 (one 13-minute customer conversation; no build work)
**Shipped today:** Talked to P, a developer paying about $15 a month for the OpenAI API on a personal RAG chatbot. No code: I was working on other projects.
**Learned:** P finds the bill "a lot of cost" but didn't mention trying a cheaper model.
**Stuck on:** —
**Tomorrow:** Other project work.

## Day 2 — 2026-12-20
**Hours worked:** 0
**Shipped today:** Nothing. I was working on other projects.
**Learned:** —
**Stuck on:** —
**Tomorrow:** —

## Day 3 — 2026-12-21
**Hours worked:** 0.1 (one 7-minute customer conversation; no build work)
**Shipped today:** Talked to D, a college friend whose creator dashboard spends about $110 a month on the Claude API. No code: I was working on other projects.
**Learned:** D isn't bothered by the cost because the product already earns money, and he likes Claude for understanding his users. Not everyone wants to switch providers.
**Stuck on:** —
**Tomorrow:** —

## Day 4 — 2026-12-22
**Hours worked:** 0
**Shipped today:** Nothing. I was working on other projects.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Start building; only two days left.

## Day 5 — 2026-12-23
**Hours worked:** 4.5 _[George to confirm: commits run from about 10:20 AM to 2:25 PM IST]_
**Shipped today:** Read the full brief and decided to build the whole thing in two days with an AI coding agent (Claude) doing most of the implementation while I directed it and made the calls. Collected list prices for 23 models from 7 providers' official pages. Built the deterministic cost engine with 13 tests, the plain-English intake with JSON Schema output, Zod validation and form fallback, Postgres rate limits and an atomic daily LLM spend cap, the form with saved state, the results page, lead capture, shareable report pages with a generated OG image, CI and the engineering docs. Created the public repo, deployed to Vercel, and connected a free Neon database (Singapore region, since India wasn't offered). Set up the AI intake on Groq's free tier (gpt-oss-120b). Lighthouse mobile scored 100 on all four categories. Testing the live intake found two bugs, both fixed with tests (29 in total). Talked to M (24 minutes) about his employee management system.
**Learned:** Levers only add up honestly if each one is measured on what's left after the previous one. A prompt rule isn't a guarantee: gpt-oss-120b marked numbers I'd typed ("200k tickets") as estimates, and an "ignore previous instructions" line in the description made it swap Claude Sonnet for another model. Both now have checks in code, not just in the prompt. From M: a cheaper model "still costs something instead of nothing", so he wants his own model.
**Stuck on:** CI failed on the first push because `tsc` rejected test fixtures typed as `NodeJS.ProcessEnv`; fixed by typing the env helpers as plain records. The GitHub integration couldn't create a repo, so I created it myself. Vercel's GitHub app couldn't see the repo until I gave it access.
**Tomorrow:** Fill in the customer conversation details, finish this log and RETRO.md, set up Resend for the report email, record the demo video, and submit.

## Day 6 — 2026-12-24
**Hours worked:** _[ ]_
**Shipped today:** Added initials, dates, lengths and a third quote to each customer conversation. Completed this build log. _[Add anything else done today.]_
**Learned:** _[ ]_
**Stuck on:** _[ ]_
**Tomorrow:** Submit.
