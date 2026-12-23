import { describe, expect, it } from "vitest";
import {
  DEFAULT_MODEL_ID,
  extractJson,
  INTAKE_FIELDS,
  intakeJsonSchema,
  intakeOutputSchema,
  IntakeValidationError,
  normaliseIntake,
  TASK_DEFAULTS,
} from "@/lib/intake/schema";
import { workloadSchema } from "@/lib/schema";

const good = {
  lines: [
    {
      label: "Support bot",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 160000,
      avgInputTokens: 3500,
      avgOutputTokens: 300,
      taskType: "chat",
      quality: "good",
      cachedPrefixShare: 0.7,
      batchableShare: 0,
      inferred: ["modelId", "avgInputTokens", "quality"],
    },
    {
      label: "Nightly ticket tagging",
      modelId: null,
      requestsPerMonth: 200000,
      avgInputTokens: null,
      avgOutputTokens: null,
      taskType: "classification",
      quality: null,
      cachedPrefixShare: null,
      batchableShare: 1,
      inferred: [],
    },
  ],
  unclear: null,
};

describe("LLM intake validation", () => {
  it("turns valid model output into complete workload lines and marks inferred values", () => {
    const out = normaliseIntake(good);
    expect(out.lines).toHaveLength(2);
    expect(workloadSchema.safeParse(out.lines).success).toBe(true);
    expect(out.inferred["ai-1"]).toEqual(["modelId", "avgInputTokens", "quality"]);
    // Nulls are filled with documented defaults and marked as inferred.
    const tagging = out.lines[1]!;
    expect(tagging.modelId).toBe(DEFAULT_MODEL_ID);
    expect(tagging.avgInputTokens).toBe(TASK_DEFAULTS.classification.input);
    expect(tagging.quality).toBe("good");
    expect(out.inferred["ai-2"]).toEqual(expect.arrayContaining(["modelId", "avgInputTokens", "avgOutputTokens", "quality", "cachedPrefixShare"]));
    expect(out.inferred["ai-2"]).not.toContain("batchableShare");
  });

  it("rejects output with wrong types, unknown enums or out-of-range shares", () => {
    const badType = structuredClone(good) as Record<string, unknown>;
    (badType.lines as Record<string, unknown>[])[0]!.requestsPerMonth = "160k";
    expect(() => normaliseIntake(badType)).toThrow(IntakeValidationError);

    const badEnum = structuredClone(good);
    (badEnum.lines[0] as Record<string, unknown>).taskType = "translation";
    expect(() => normaliseIntake(badEnum)).toThrow(IntakeValidationError);

    const badShare = structuredClone(good);
    badShare.lines[0]!.cachedPrefixShare = 70; // percent instead of 0..1
    expect(() => normaliseIntake(badShare)).toThrow(IntakeValidationError);

    expect(() => normaliseIntake({ lines: "none" })).toThrow(IntakeValidationError);
    expect(() => normaliseIntake(null)).toThrow(IntakeValidationError);
  });

  it("replaces a model id that is not in the catalog instead of trusting it", () => {
    const hallucinated = structuredClone(good);
    hallucinated.lines[0]!.modelId = "gpt-4o";
    const out = normaliseIntake(hallucinated);
    expect(out.lines[0]!.modelId).toBe(DEFAULT_MODEL_ID);
    expect(out.inferred["ai-1"]).toContain("modelId");
  });

  it("treats an empty extraction as a failure so the UI falls back to the form", () => {
    expect(() => normaliseIntake({ lines: [], unclear: "Describe your workload" })).toThrow(IntakeValidationError);
  });

  it("extracts JSON from fenced or chatty replies and rejects replies without JSON", () => {
    expect(extractJson('Here you go:\n```json\n{"lines": [], "unclear": null}\n```')).toEqual({ lines: [], unclear: null });
    expect(extractJson('{"a": 1}')).toEqual({ a: 1 });
    expect(() => extractJson("Sorry, I can't help with that.")).toThrow(IntakeValidationError);
    expect(() => extractJson("{ not json }")).toThrow(IntakeValidationError);
  });

  it("keeps the JSON Schema sent to the model in sync with the Zod schema used to validate it", () => {
    const zodKeys = Object.keys(intakeOutputSchema.shape.lines.element.shape).sort();
    const jsonKeys = [...intakeJsonSchema.properties.lines.items.required].sort();
    expect(jsonKeys).toEqual(zodKeys);
    expect(intakeJsonSchema.properties.lines.items.properties.inferred.items.enum).toEqual([...INTAKE_FIELDS]);
  });
});
