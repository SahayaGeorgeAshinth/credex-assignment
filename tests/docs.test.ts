import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS, PRICING_CHECKED_ON } from "@/data/models";
import { TASK_TYPES } from "@/lib/engine/types";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const usd = (n: number) => `$${Number(n.toFixed(4))}`;

describe("documentation matches the engine", () => {
  it("lists every catalog price in PRICING_SOURCES.md with its source and check date", () => {
    const doc = read("PRICING_SOURCES.md");
    for (const m of MODELS) {
      const line = doc.split("\n").find((l) => l.includes(`(\`${m.id}\`)`));
      expect(line, `${m.id} missing from PRICING_SOURCES.md`).toBeDefined();
      expect(line).toContain(`input ${usd(m.pricing.inputPerM)} / output ${usd(m.pricing.outputPerM)}`);
      expect(line).toContain(m.sourceUrl);
      expect(line).toContain(`checked ${PRICING_CHECKED_ON}`);
      if (m.pricing.cachedInputPerM !== null) expect(doc).toContain(`read ${usd(m.pricing.cachedInputPerM)} per 1M`);
    }
  });

  it("shows the same quality tiers in MODEL_TIERS.md as the engine uses", () => {
    const rows = read("MODEL_TIERS.md").split("\n").filter((l) => l.startsWith("| ") && /\| \d \|/.test(l));
    for (const m of MODELS) {
      const base = m.name.replace(/\s*\(.*\)$/, "");
      const row = rows.find((r) => r.startsWith(`| ${base} `));
      expect(row, `${m.name} missing from MODEL_TIERS.md`).toBeDefined();
      const cells = row!.split("|").slice(2, 8).map((c) => Number(c.trim()));
      expect(cells).toEqual(TASK_TYPES.map((t) => m.tiers[t]));
    }
  });
});
