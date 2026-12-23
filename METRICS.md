# METRICS.md

> Draft for George to review and make his own.

TokenTrim is a lead-generation tool that most people use a few times a year: when a bill surprises them, when a price changes, or before a budget review. So success is not daily use. It's whether the tool regularly puts teams with real, capturable savings in front of Meterline.

## North Star metric

**Qualified reports per week: completed reports showing at least $1,000/month in savings whose owner left an email.**

Why this one:
- It counts the only outcome that turns into Meterline revenue: a team with a big enough bill to be worth a call, who has raised their hand.
- It can't be gamed by traffic alone. A viral post that brings students running toy numbers raises visits, not this.
- It moves weekly, long before revenue does.

## Three input metrics

1. **Report completion rate:** visitors who reach the tool → reports with results shown. Measures whether the form and the AI intake actually make token counts easy. Target 30%+.
2. **High-savings share:** completed reports with savings over $1,000/month. Measures whether we're reaching the right audience (teams spending thousands, not tens). Target 15%+.
3. **Email capture rate on high-savings reports:** high-savings reports → email left (report, call or alert). Measures whether people trust the numbers enough to want them saved or to talk. Target 25%+.

Qualified reports ≈ visitors × completion × high-savings share × email capture. Each lever has a different owner: completion is product, share is distribution, capture is trust and copy.

We also watch, but don't steer by, share-link clicks, intake fallbacks by reason, and calls booked.

## What to instrument first

1. **Funnel events, server side, no third-party tracker:** `report_created` (with savings band, verdict, number of lines, whether the AI intake was used), `lead_created` (with intent), and `report_viewed` on `/r/:id` with a referrer (to see which shares bring visitors). Most of this is already in the database; it needs a weekly query, not a new tool.
2. **Intake outcomes:** success vs each fallback reason, and how many inferred fields users then edited. A high edit rate on one field (say output tokens) tells us where the prompt or defaults are wrong.
3. **Top-of-funnel:** a privacy-friendly page-view counter (Vercel Analytics or Plausible) so completion rate has a denominator.

## What number would make us change direction

- **Completion rate below 15% after the first 300 visitors:** the form is the problem. Stop distribution work and simplify input (fewer fields, better AI defaults, a usage-CSV import).
- **High-savings share below 5% after 500 reports:** we're reaching hobbyists. Shift effort from Hacker News and Reddit to B2B channels (newsletters for engineering leaders, the Meterline dashboard, SEO pages for specific expensive model comparisons).
- **Fewer than 1 call booked per 500 reports after three months:** people use the tool but don't want Meterline. Keep the tool as a brand and SEO asset, and test a different offer (for example a self-serve routing trial) before investing more in it as a sales channel.
