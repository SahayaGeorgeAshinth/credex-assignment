# BUILD_LOG.md

The brief arrived on 19 Dec 2026 (Internshala) and is due 24 Dec 2026, 11:59 PM IST. Commit times in git are UTC (IST is UTC+5:30).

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
**Tomorrow:** —

## Day 5 — 2026-12-23
**Hours worked:** 4.5 (commits run from about 10:20 AM to 2:25 PM IST)
**Shipped today:** Asked Claude, an AI coding agent, to build the app; it wrote most of the code and the design. I talked to M, created the GitHub repo, connected GitHub to Vercel, created the Neon database and added the Groq AI key. Claude collected list prices for 23 models from 7 providers' official pages and built the deterministic cost engine with 13 tests, the plain-English intake with JSON Schema output, Zod validation and form fallback, Postgres rate limits and an atomic daily LLM spend cap, the form with saved state, the results page, lead capture, shareable report pages with a generated OG image, CI and the engineering docs. The app is deployed on Vercel with a free Neon database (Singapore region, since India wasn't offered), and the AI intake runs on Groq's free tier (gpt-oss-120b). Lighthouse mobile scored 100 on all four categories. Testing the live intake found two bugs, both fixed with tests (29 in total). The talk with M took 24 minutes.
**Learned:** Levers only add up honestly if each one is measured on what's left after the previous one. A prompt rule isn't a guarantee: gpt-oss-120b marked numbers the user typed ("200k tickets") as estimates, and an "ignore previous instructions" line in the description made it swap Claude Sonnet for another model. Both now have checks in code, not just in the prompt. From M: a cheaper model "still costs something instead of nothing", so he wants his own model.
**Stuck on:** CI failed on the first push because `tsc` rejected test fixtures typed as `NodeJS.ProcessEnv`; fixed by typing the env helpers as plain records. The GitHub integration couldn't create a repo, so I created it myself. Vercel's GitHub app couldn't see the repo until it was given access.
**Tomorrow:** Fill in the customer conversation details, finish this log and RETRO.md, set up Resend for the report email, record the demo video, and submit.

## Day 6 — 2026-12-24
**Hours worked:** About 4
**Shipped today:** Answered questions so the customer conversations (initials, dates, lengths, a third quote each, and M's stage), this build log and the retro could be filled in. Claude fixed an already-efficient line showing an arrow from a model to itself ("Claude Haiku 5.5 → Claude Haiku 5.5"), and the share text that said a team "could save $0.00/month". Claude made a captioned demo video from screenshots of the live site. Set up the report email: Claude added ashinth.in in Resend and, after my yes, its four DNS records in Hostinger, and saved the sender address in Vercel; I created the Resend API key and added it in Vercel, and the site was redeployed. A test report from the live site reached my Gmail inbox from reports@ashinth.in, and its link opened the report.
**Learned:** The "already efficient" path needs the same care as the big-savings path; it's the honest answer for small users like P, and it read badly.
**Stuck on:** The report email needed my own Resend account, a verified domain and an API key, which only I could set up; it works now.
**Tomorrow:** —
