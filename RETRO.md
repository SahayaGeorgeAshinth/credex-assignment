# RETRO.md

> Draft for George. Each answer must be 150–400 words, in George's own words and from his own experience. The notes under each question are facts from the build log and git history to write from; replace them with your answer.

## 1. The hardest bug you hit, and how you found it

_Notes to write from:_ The first CI run on GitHub failed even though every test passed locally. The failing step was type-check, not tests: `tests/guards.test.ts` cast plain objects like `{ LLM_DAILY_CAP_USD: "500" }` to `NodeJS.ProcessEnv`, and Next.js's type definitions make `NODE_ENV` a required property, so `tsc` rejected the cast. Vitest strips types without checking them, which is why the tests still ran green locally. The fix (commit `fix: accept plain env records…`) typed the config helpers as `Record<string, string | undefined>`. Lesson: run the same commands locally that CI runs (`npm run typecheck`), not only `npm test`.

_[Your answer: what you suspected, what you tried, what worked.]_

## 2. A decision you reversed during the week, and what changed your mind

_Notes to write from:_ The engine first recommended the cheapest model that met the quality tier, from any provider. The first sample report (a support bot on GPT-6.3 Astra, "good enough" quality) recommended Mistral 5 Flash, a public-preview model, for a 99% saving. That's not advice an engineer would act on. Two changes followed: preview models are never recommended, and a "only suggest models from my current provider" option was added (which also matched what the creator-dashboard founder said about not wanting to switch). The same report then recommended DeepSeek V4.1 Flash, a production model.

_[Your answer.]_

## 3. How your intake prompt evolved: one input that broke an early version and how you fixed it

_Notes to write from:_ Fill in after testing the deployed intake with real descriptions. Good inputs to try: the brief's example; a description with no volumes; one in mixed languages; one naming an old model ("GPT-4o", "Claude 3"); one with percentages for shares ("70% of the prompt is the same"); something off-topic. Record the input, the bad output, and the prompt or code change (see PROMPTS.md, "What I tried that didn't work").

_[Your answer.]_

## 4. How you used AI coding tools

_Notes to write from:_ Must be disclosed. Claude (an AI coding agent, used through Claude Duet on a voice call and in chat) wrote most of the code and first drafts of the docs from my instructions; I set the requirements, made the product decisions, ran the customer conversations, reviewed the results and asked for changes. Things not trusted to the AI: the customer conversations (my own interviews, written up only from what I reported), the build log and this retro, and the final check of prices on the providers' pages. A time it was wrong and got caught: the type error above, caught by CI rather than locally. Also, the first write-up of the customer notes added interpretations of what people "didn't know" that they never said; those lines were cut so the file only says what each person actually said.

_[Your answer: which tools, for what, what you didn't trust them with, one time they were wrong and you caught it.]_

## 5. Self-rating (1–10), one sentence each

- **Discipline: 5** — I started on day 5 because of other projects, then finished in time.
- **Code quality: 7** — It has 29 tests, but AI wrote most of the code.
- **Design sense: 7** — The page is simple and fast, but I didn't test it with users.
- **Problem-solving: 8** — Testing the live app turned up two real bugs, and both got fixed.
- **Product thinking: 8** — I talked to people who pay for AI and used what they said.
