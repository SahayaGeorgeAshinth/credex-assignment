# GTM.md

> Draft for George to review and make his own.

## Target user

**The founding engineer or first platform engineer at a seed to Series A software startup (5–40 people) whose product calls an LLM API in production and whose monthly API bill has just passed about $2,000.** They chose a model at launch, usually a flagship, and the bill now shows up in the founder's monthly spend review. They own the integration, they have no time to benchmark models, and nobody else on the team will.

A secondary segment, indie developers spending $10–150 a month (two of our three interviews), rarely buys but spreads tools.

## The moment they need this

Something just made the bill visible:
- the founder forwards the OpenAI or Anthropic invoice with "why is this $4k?";
- a usage-alert email from the provider;
- a pricing change, like a promo price ending (Gemini 3.8 Flash doubles on 1 Jan 2027);
- they're preparing a board update or a fundraise and gross margin per user looks bad.

What they search for: "reduce OpenAI API costs", "cheaper alternative to GPT", "Claude vs GPT price", "LLM pricing calculator", "prompt caching savings", "batch API worth it". TokenTrim should rank for these with one generated comparison page per popular model pair.

## Where they spend time

- **Hacker News** (Show HN, and threads about model launches and price changes, which happen almost monthly).
- **X:** AI-engineering accounts that post evals and cost breakdowns, and provider dev-rel lists.
- **Reddit:** r/LocalLLaMA (self-hosting and cost), r/OpenAI, r/ClaudeAI, r/SaaS, r/startups.
- **Discord:** provider developer servers and AI-builder communities (LangChain, LlamaIndex, Vercel AI SDK, Hugging Face).
- **Newsletters:** Latent Space, TLDR AI, Ben's Bites, The Pragmatic Engineer.
- **Indie Hackers** and Product Hunt for the solo-builder segment.
- Indian startup WhatsApp groups and college tech clubs, where George already has access.

## First 100 users in 30 days, no paid budget

**Week 1 — seed with people I know (target 25 users).** Send personal messages to the people from our customer conversations and 30 more builders from LinkedIn and college networks who ship LLM features, with a pre-filled link. Ask each for one thing that was wrong, and fix the top three that week.

**Week 2 — launch where builders are (target +40).** Show HN post that leads with a real (anonymised) report rather than the tool: "Show HN: I priced 23 LLMs per task so you can see what your API bill should be". Post the same day in r/SaaS and r/LocalLLaMA with a real (anonymised) report link. The report URL and its preview image do the explaining.

**Week 3 — content from data (target +25).** Publish "What 50 LLM workloads taught us about API costs" using anonymised, aggregated reports (which levers mattered most, typical savings by task type). Thread it on X with the lever chart. Pitch it to two newsletters.

**Week 4 — ride the news (target +10 and a repeatable loop).** Every price change is a reason to post: "Gemini Flash doubles on 1 Jan — here's what it does to a 100k-chat support bot", with a link that opens the tool pre-filled. Launch on Product Hunt at the end of the month with the first users as supporters.

Throughout, every shared report link is an ad: the preview image and the "What would your stack save?" button are the growth loop.

## A channel only Meterline could use

**Meterline's own gateway and billing data.** Meterline already sees which models its customers' traffic goes to and which requests are easy. It can (1) put "Run a TokenTrim report on last month's usage" inside its dashboard and invoices for trial users, and (2) publish aggregated, anonymised benchmarks ("teams who route classification traffic save 62% on average") that no one else has the data to produce. Those numbers make the free tool more credible and feed the content plan above.

## What good week-1 numbers look like

| Metric | Good for week 1 |
|---|---|
| Visitors who reach the tool | 300 |
| Reports completed (results shown) | 90 (30% of visitors) |
| Reports shared (link copied or posted) | 15 |
| Emails captured | 20 |
| Reports with savings over $1,000/month | 5 |
| Meterline calls requested | 2 |
| Bug or accuracy reports from real users | 5+ (we want these) |

If fewer than 20% of visitors finish a report, the problem is the form, not distribution, and that's the first thing to fix.
