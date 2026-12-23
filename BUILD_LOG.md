# BUILD_LOG.md

> Draft for George to review and rewrite in his own words. Entries record only what actually happened; fields in _[brackets]_ are George's to fill. The brief arrived on 19 Dec 2026 (Internshala) and is due 24 Dec 2026, 11:59 PM IST.

## Day 1 — 2026-12-19
**Hours worked:** 0
**Shipped today:** Nothing. _[One-line reason, in George's words.]_
**Learned:** —
**Stuck on:** —
**Tomorrow:** —

## Day 2 — 2026-12-20
**Hours worked:** 0
**Shipped today:** Nothing. _[One-line reason.]_
**Learned:** —
**Stuck on:** —
**Tomorrow:** —

## Day 3 — 2026-12-21
**Hours worked:** 0
**Shipped today:** Nothing. _[One-line reason.]_
**Learned:** —
**Stuck on:** —
**Tomorrow:** —

## Day 4 — 2026-12-22
**Hours worked:** 0
**Shipped today:** Nothing. _[One-line reason.]_
**Learned:** —
**Stuck on:** —
**Tomorrow:** —

## Day 5 — 2026-12-23
**Hours worked:** _[George's hours]_
**Shipped today:** Read the full brief and decided to build the whole thing in two days with an AI coding agent (Claude) doing most of the implementation while I directed it and made the calls. Collected current list prices for 23 models from 7 providers' official pages. Built the deterministic cost engine (downgrade, routing, caching, batch, Meterline discount) with 13 tests, the plain-English intake with JSON Schema output, Zod validation and form fallback, Postgres-backed rate limits and an atomic daily LLM spend cap, the form with saved state, the results page, lead capture, shareable report pages with a generated OG image, CI, and the engineering docs. Created the public repo and pushed. Talked to four people who pay for LLMs and wrote up three of them.
**Learned:** Levers only add up honestly if each one is measured on what's left after the previous one; measuring each against the original bill double-counts. My first sample report recommended a preview Mistral model for a 99% saving, which taught me that "cheapest model that meets the tier" isn't enough: I needed to exclude preview models and let teams stay with their provider. From my interviews: people find the bill high but don't think of switching models, and one friend's answer to a $50–60 bill was to build his own model.
**Stuck on:** CI failed on the first push: the tests passed locally, but `tsc` rejected test fixtures cast to `NodeJS.ProcessEnv` because Next.js makes `NODE_ENV` required. Fixed by typing the env helpers as plain records. Also: the GitHub integration couldn't create a repo, so I created it myself; and browser downloads are blocked in the build environment, so screenshots and Lighthouse wait until the app is deployed.
**Tomorrow:** Deploy to Vercel with Neon and Resend, test the AI intake against the live model and record what breaks, run Lighthouse on mobile, add screenshots and the demo video, verify prices on the provider pages once more, and finish RETRO.md.

## Day 6 — 2026-12-24
**Hours worked:** _[ ]_
**Shipped today:** _[ ]_
**Learned:** _[ ]_
**Stuck on:** _[ ]_
**Tomorrow:** Submit.
