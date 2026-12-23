import { readFileSync } from "node:fs";
/**
 * Prints the price list section of PRICING_SOURCES.md from the model catalog,
 * so the doc and the engine can never disagree. Run: npm run docs:pricing
 */
import { MODELS, PROVIDERS, PRICING_CHECKED_ON } from "../src/data/models";

const usd = (n: number) => `$${Number(n.toFixed(4))}`;
const out: string[] = [];
for (const p of PROVIDERS) {
  out.push(`## ${p.name}`, "");
  for (const m of MODELS.filter((x) => x.providerId === p.id)) {
    const pr = m.pricing;
    out.push(
      `- ${m.name} (\`${m.id}\`): input ${usd(pr.inputPerM)} / output ${usd(pr.outputPerM)} per 1M tokens — ${m.sourceUrl} — checked ${PRICING_CHECKED_ON}`,
    );
    if (pr.cachedInputPerM !== null) {
      const write = pr.cacheWritePerM !== null ? usd(pr.cacheWritePerM) : `${usd(pr.inputPerM)} (no write premium)`;
      out.push(
        `  - Prompt caching: write ${write} / read ${usd(pr.cachedInputPerM)} per 1M tokens — ${m.sourceUrl} — checked ${PRICING_CHECKED_ON}`,
      );
    } else {
      out.push(`  - Prompt caching: not offered for this model — ${m.sourceUrl} — checked ${PRICING_CHECKED_ON}`);
    }
    out.push(
      pr.batchDiscount !== null
        ? `  - ${p.id === "deepseek" ? "Off-peak (used as the batch lever)" : "Batch"}: ${Math.round(pr.batchDiscount * 100)}% off input and output — ${p.pricingUrl} — checked ${PRICING_CHECKED_ON}`
        : `  - Batch: no discount used (not listed for this model) — ${p.pricingUrl} — checked ${PRICING_CHECKED_ON}`,
    );
    if (m.note) out.push(`  - Note: ${m.note}`);
  }
  out.push("");
}
const header = readFileSync(new URL("./pricing-header.md", import.meta.url), "utf8");
console.log(header + "\n" + out.join("\n"));
