# UNIT_ECONOMICS.md

> Draft for George to review and make his own. All numbers are assumptions, stated so they can be argued with.

## What a converted customer is worth to Meterline

Meterline earns the spread between its committed-capacity cost and its price.

| Assumption | Value | Why |
|---|---|---|
| Typical customer's LLM list spend routed through Meterline | $8,000/month | Teams flagged with over $1,000/month in savings usually spend $5k–$20k. |
| Customer price | 20% off list → $6,400/month | The discount the brief tells us to assume. |
| Meterline's cost | 30% off list → $5,600/month | Committed-use deals at volume. |
| Gross profit | $800/month ($9,600/year) | 12.5% gross margin on revenue. |
| Average customer lifetime | 24 months | Gateways are sticky once routing is tuned. |
| **Lifetime gross profit (LTV)** | **$19,200** | $800 × 24, undiscounted. |
| Annual revenue per customer | $76,800 | $6,400 × 12. |

With LTV ≥ 3 × CAC, **CAC must stay under about $6,400 per paying customer.**

## Customer acquisition cost by channel

Acquisition has two costs: getting a report run (marketing) and turning a high-savings report into a customer (sales).

**Cost per report**, valuing founder or marketer time at $50/hour:

| Channel (from GTM.md) | Cost | Reports | Cost per report |
|---|---|---|---|
| Personal outreach (week 1) | 10 hours = $500 | 25 | $20 |
| Show HN + Reddit launch | 15 hours = $750 | 250 | $3 |
| Data report + X thread + newsletter pitches | 20 hours = $1,000 | 300 | $3.30 |
| Price-change posts (monthly, ongoing) | 4 hours = $200/month | 80/month | $2.50 |
| SEO comparison pages (after month 2) | $1,500 setup, ~$0 after | 400 over 6 months | $3.75, falling |
| Meterline dashboard and invoices | Engineering already paid for | ongoing | ~$0 |
| **Blended assumption** | | | **$4 per report** |

**Cost per sales step:** a discovery call plus follow-up is about 3 hours of a seller's time ($180); closing (proposal, security review, setup) is about 10 more hours ($600).

## Conversion rates needed

Let *p* be the share of reports that book a call, and assume 20% of calls become paying customers. Per paying customer:

- calls needed = 1 / 0.2 = 5 → 5 × $180 = **$900**
- closing effort = **$600**
- reports needed = 5 / *p* → cost = 5 / *p* × $4 = **$20 / *p***

CAC = $1,500 + $20 / *p*. For CAC ≤ $6,400:

$20 / *p* ≤ $4,900 → ***p* ≥ 0.41%**

So the funnel works if **at least 1 in about 250 reports books a call** and 1 in 5 calls closes. Check: if 15% of reports show over $1,000/month in savings and 5% of those book a call, *p* = 0.75%, comfortably above the line. At *p* = 0.75%, CAC ≈ $4,200 and LTV/CAC ≈ 4.6.

If the call-to-paid rate is only 10%, calls double and the required *p* rises to about 1.0%. That is the number to watch.

## What has to be true for $1M ARR in 18 months

Counting ARR as what customers pay Meterline:

- $1,000,000 / $76,800 per customer ≈ **13 customers**, or 26 at half that size.
- At a 20% close rate: 65–130 calls.
- At *p* = 0.75%: **about 8,700–17,000 reports** over about 15 selling months: **600–1,150 reports a month**.

For that to be true:
1. **Traffic:** about 2,000–4,000 visitors a month reaching the tool at a 30% completion rate. That needs SEO pages and price-change posts working by month 4.
2. **Mix:** at least 15% of reports come from teams spending over $5k/month. Our interviews were at $15–110/month, so the Meterline dashboard and B2B newsletters have to bring larger teams.
3. **Trust:** the numbers must survive a prospect's engineer checking them, or calls won't convert at 20%.

If after three months fewer than 1 in 500 reports books a call, the tool is a brand and SEO asset, not a sales channel (see METRICS.md).
