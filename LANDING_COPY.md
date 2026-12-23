# LANDING_COPY.md

> Draft for George to review and make his own. This is the copy used on the live landing page.

## Hero

**Headline (7 words):** Find out what your LLM bill should be.

**Subheadline (22 words):** Describe your workload and see, in seconds, which cheaper models meet your quality bar and which pricing levers you're missing. Free, no login.

**Trust line under the hero:** 23 models from 7 providers · official list prices, dated · AI never touches the math

## Primary CTA

**Button:** Calculate my savings

Secondary action next to the text box: **Fill the form for me** (the AI intake).

On the results page:
- savings over $1,000/month → **Book a call with Meterline**
- savings under $50/month → **Notify me when prices drop**
- otherwise → **Email my report**

## Social proof block

> **Mocked for this assignment, not real customers.**
>
> "We were sending every ticket-tagging call to a flagship model. TokenTrim showed the same job on a small model for under a tenth of the cost." — _Engineering lead, Series A support-software startup (mock)_
>
> "The useful part was the batch line. Our nightly summaries didn't need to be real-time, and we'd never thought about it." — _Founding engineer, seed-stage analytics startup (mock)_
>
> "It told us we were already efficient. Weirdly, that's why I trust it." — _Indie developer (mock)_

## FAQ

**Is my data stored?**
Your form is saved only in your own browser until you calculate. When you calculate, we store the workload numbers and the results so your report can have a share link. If you leave your email, it's stored separately and never appears on the public report. We store your IP address only as a one-way hash, for rate limiting.

**How accurate is this?**
The costs are exact arithmetic on each provider's published list prices, with the date we checked them shown on every report. Your real bill depends on how accurate your token counts are and on discounts you may already have. Model recommendations rely on public benchmarks by task type, so test a cheaper model on a sample of your own prompts before switching.

**Do you use AI to calculate my savings?**
No. AI only turns your plain-English description into form fields, which you check before anything is calculated. Every number on the results page comes from deterministic code that's open source.

**I don't want to switch providers. Is this still useful?**
Yes. Tick "Only suggest models from my current provider" and you'll only see options you can adopt with a model-name change, plus caching and batch savings on the model you already use.

**Who is Meterline and why is this free?**
Meterline sells discounted committed API capacity and runs a routing gateway. The tool is free because some teams with large bills will want help capturing the savings. If your savings are small, the tool says so.
