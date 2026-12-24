# USER_INTERVIEWS.md

The submission form refers to this file name; the brief asks for CUSTOMER_CONVERSATIONS.md. The notes below are the same as in [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md), copied here so both names lead to them.


Notes from real conversations George had with people who pay for LLMs. They were written up from George's own account of each conversation. Quotes are the words as George recalled them after each conversation, with grammar tidied only. Dates are the days George gave (Saturday, Monday, Wednesday of the build week).

---

## Conversation 1 — RAG chatbot developer (LinkedIn)

- **Name or initials:** P
- **Role:** Developer
- **Company stage:** Individual / personal project
- **Date and length:** Saturday 19 Dec 2026, 13 minutes
- **Approximate monthly LLM spend:** about $15 (OpenAI API, pay as you go)

**What they use it for.** He built a RAG system and a chatbot on top of it for a personal project, calling the ChatGPT (OpenAI) API and paying as he goes.

**Quotes**
- "Around 15 something dollars" a month on the OpenAI API.
- He said it's "a lot of cost" for a personal project.
- He picked ChatGPT "for intelligence", and he is "worried about cost."

**Most surprising thing.** He said the bill is a lot for him, but he didn't mention using a cheaper model to bring it down.

**What it changed in the product.** This is exactly the "picked one model at launch and never revisited it" user from the brief, at small scale. What he said fits how TokenTrim's results handle small savings: under $50/month is called "already efficient" rather than dressed up, with price-drop alerts offered instead of a sales call.

---

## Conversation 2 — Creator dashboard founder (college friend)

- **Name or initials:** D
- **Role:** Founder / developer
- **Company stage:** Early product with paying users
- **Date and length:** Monday 21 Dec 2026, 7 minutes
- **Approximate monthly LLM spend:** about $110 (Claude API)

**What they use it for.** A platform where someone with a YouTube channel and an Instagram profile manages both from one dashboard. An AI chat box analyses their weekly and monthly reports and how each video performs, using the Claude API.

**Quotes**
- He "roughly spends around $110 monthly" on the Claude API.
- Cost doesn't bother him because he is "already getting" revenue from it, "so it's working."
- He stays with Claude "for user easy access" and for Claude's capability of "understanding users."

**Most surprising thing.** The cost doesn't bother him, because the product already earns money.

**What it changed in the product.** Not everyone wants to switch providers to save money. What he said fits the "Only suggest models from my current provider" option, so a team that is happy with its provider still sees savings it can take with a model-name change, caching or batch. His weekly and monthly reports are also a natural batch workload (nobody needs them within the hour), which the batch lever is built to catch.

---

## Conversation 3 — Employee management system builder (college friend)

- **Name or initials:** M
- **Role:** Developer
- **Company stage:** Live, no paid users
- **Date and length:** Wednesday 23 Dec 2026, 24 minutes
- **Approximate monthly LLM spend:** about $50–60 (OpenAI API)

**What they use it for.** An employee management system that calls the ChatGPT (OpenAI) API "to manage seats, and optimize data, and data sets."

**Quotes**
- He spends "around 50 to $60" a month on the API.
- "It was irritating to spend this much amount to API, so I am going to create my own AI model."
- Asked why not a cheaper model: "A cheaper one still costs something, instead of nothing."

**Most surprising thing.** His answer to the bill was to plan building his own AI model rather than to look for a cheaper one.

**What it changed in the product.** What he said fits a choice already in the product: TokenTrim includes hosted open-weight models (GPT OSS and Qwen on Groq, Kimi, GLM and Qwen on Together) next to the big providers, so someone thinking "I'll run my own model" can see what an open-weight model costs per month without running anything. His tasks (data clean-up, structured updates) are classification and extraction work, where small models are rated Good.

---

## Extra conversation (not an API user) — Parvati Agencies, van-sales distribution

- **Name or initials:** Not shared
- **Role:** Business owner (client of George Studio)
- **Company stage:** Running van-sales distribution business
- **Approximate monthly LLM spend:** ChatGPT Go subscription (not the API)

They use ChatGPT for planning: how to manage distribution, where to get leads and stock, where to buy and where to sell, and profit and loss. George reported that "the entire business plan was made with the help of AI." Since they pay for a subscription rather than per token, TokenTrim isn't for them today; it's listed here because it was a real conversation, but it isn't counted as one of the three.
