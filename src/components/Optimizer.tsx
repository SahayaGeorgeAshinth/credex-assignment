"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MODELS, PROVIDERS } from "@/data/models";
import { calculateReport } from "@/lib/engine/engine";
import {
  QUALITY_LABELS,
  QUALITY_LEVELS,
  TASK_LABELS,
  TASK_TYPES,
  type ReportResult,
  type WorkloadLine,
} from "@/lib/engine/types";
import { workloadSchema, MAX_LINES } from "@/lib/schema";
import type { IntakeField } from "@/lib/intake/schema";
import { formatUsd } from "@/lib/format";
import { Headline, LeverChart, LineBreakdown, MeterlineCta, Verdict } from "./ResultsView";
import { LeadCapture } from "./LeadCapture";
import { SharePanel } from "./SharePanel";

const STORAGE_KEY = "tokentrim:v1";
const MAX_DESCRIPTION = 2000;

type Inferred = Record<string, IntakeField[]>;

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function blankLine(): WorkloadLine {
  return {
    id: newId(),
    label: "",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 50_000,
    avgInputTokens: 2000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good",
    cachedPrefixShare: 0.5,
    batchableShare: 0,
  };
}

interface Saved {
  lines: WorkloadLine[];
  inferred: Inferred;
  description: string;
}

export function Optimizer() {
  const [lines, setLines] = useState<WorkloadLine[]>(() => [{ ...blankLine(), label: "Support chatbot" }]);
  const [inferred, setInferred] = useState<Inferred>({});
  const [description, setDescription] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [intakeState, setIntakeState] = useState<"idle" | "loading">("idle");
  const [intakeMsg, setIntakeMsg] = useState<{ kind: "info" | "warn" | "error"; text: string } | null>(null);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [resultLines, setResultLines] = useState<WorkloadLine[]>([]);
  const [report, setReport] = useState<{ id: string; url: string } | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Restore saved form state after hydration (localStorage is browser-only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Saved;
        const ok = workloadSchema.safeParse(saved.lines);
        if (ok.success) setLines(ok.data);
        if (saved.inferred && typeof saved.inferred === "object") setInferred(saved.inferred);
        if (typeof saved.description === "string") setDescription(saved.description.slice(0, MAX_DESCRIPTION));
      }
    } catch {
      // Corrupt storage: start fresh.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, inferred, description } satisfies Saved));
    } catch {
      // Storage full or blocked: the form still works.
    }
  }, [lines, inferred, description, loaded]);

  const modelsByProvider = useMemo(
    () => PROVIDERS.map((p) => ({ p, models: MODELS.filter((m) => m.providerId === p.id) })),
    [],
  );

  function update(id: string, patch: Partial<WorkloadLine>) {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    // Once the user edits a field, it is no longer an estimate.
    const fields = Object.keys(patch) as IntakeField[];
    setInferred((inf) => (inf[id] ? { ...inf, [id]: inf[id]!.filter((f) => !fields.includes(f)) } : inf));
  }

  async function runIntake() {
    setIntakeMsg(null);
    if (description.trim().length < 10) {
      setIntakeMsg({ kind: "warn", text: "Add a sentence or two about your workload first." });
      return;
    }
    setIntakeState("loading");
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description }),
        signal: AbortSignal.timeout(30_000),
      });
      const data = (await res.json()) as
        | { ok: true; lines: WorkloadLine[]; inferred: Inferred; unclear: string | null; warning?: string | null }
        | { ok: false; message: string };
      if (!data.ok) {
        setIntakeMsg({ kind: "warn", text: data.message });
      } else {
        const ids = data.lines.map(() => newId());
        const mapped = data.lines.map((l, i) => ({ ...l, id: ids[i]! }));
        const inf: Inferred = {};
        data.lines.forEach((l, i) => (inf[ids[i]!] = data.inferred[l.id] ?? []));
        setLines(mapped);
        setInferred(inf);
        setResult(null);
        const estimated = Object.values(inf).reduce((n, f) => n + f.length, 0);
        setIntakeMsg({
          kind: data.warning ? "warn" : "info",
          text: `${data.warning ? `${data.warning} ` : ""}We filled in ${mapped.length} workload line${mapped.length === 1 ? "" : "s"}. ${
            estimated ? `${estimated} value${estimated === 1 ? " was" : "s were"} estimated and marked in yellow; check them, then calculate.` : "Check the values, then calculate."
          }${data.unclear ? ` One question: ${data.unclear}` : ""}`,
        });
        requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    } catch {
      setIntakeMsg({ kind: "warn", text: "The AI helper didn't answer in time. Please fill in the form below; it works the same." });
    } finally {
      setIntakeState("idle");
    }
  }

  async function calculate() {
    setFormError(null);
    const parsed = workloadSchema.safeParse(lines);
    if (!parsed.success) {
      setFormError("Some values are missing or out of range. Check that every number is filled in and shares are between 0 and 100%.");
      return;
    }
    const r = calculateReport(parsed.data);
    setResult(r);
    setResultLines(parsed.data);
    setReport(null);
    setReportError(null);
    requestAnimationFrame(() => resultsRef.current?.focus());
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines: parsed.data }),
      });
      const data = (await res.json()) as { ok: true; id: string; url: string } | { ok: false; message: string };
      if (data.ok) setReport({ id: data.id, url: data.url });
      else setReportError(data.message);
    } catch {
      setReportError("We couldn't save a shareable link right now. Your results are still correct.");
    }
  }

  return (
    <div className="stack">
      <section className="card" aria-labelledby="intake-title">
        <h2 id="intake-title">Describe your workload in plain English</h2>
        <p className="small muted">
          Optional. We&apos;ll turn it into the form below for you to check. Example: &ldquo;We run a support bot on
          GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.&rdquo;
        </p>
        <label htmlFor="intake" className="sr-only">Workload description</label>
        <textarea
          id="intake"
          value={description}
          maxLength={MAX_DESCRIPTION}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What do you use LLMs for, which model, and roughly how much?"
        />
        <div className="row" style={{ justifyContent: "space-between", marginTop: 8 }}>
          <button type="button" className="button secondary" onClick={runIntake} disabled={intakeState === "loading"}>
            {intakeState === "loading" ? "Reading your description…" : "Fill the form for me"}
          </button>
          <span className="small muted">{description.length}/{MAX_DESCRIPTION}</span>
        </div>
        <div aria-live="polite">
          {intakeMsg && <p className={`notice ${intakeMsg.kind}`} style={{ marginTop: 10 }}>{intakeMsg.text}</p>}
        </div>
      </section>

      <section ref={formRef} aria-labelledby="form-title" className="stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 id="form-title" style={{ margin: 0 }}>Your workload</h2>
          <span className="small muted">Saved in this browser as you type.</span>
        </div>
        {lines.map((l, idx) => (
          <LineEditor
            key={l.id}
            line={l}
            index={idx}
            inferred={inferred[l.id] ?? []}
            canRemove={lines.length > 1}
            modelsByProvider={modelsByProvider}
            onChange={(patch) => update(l.id, patch)}
            onRemove={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}
          />
        ))}
        <div className="row">
          <button
            type="button"
            className="button secondary"
            onClick={() => setLines((ls) => [...ls, { ...blankLine(), label: `Workload ${ls.length + 1}` }])}
            disabled={lines.length >= MAX_LINES}
          >
            Add another workload
          </button>
          <button type="button" className="button primary" onClick={calculate}>Calculate my savings</button>
        </div>
        {formError && <p className="notice error" role="alert">{formError}</p>}
      </section>

      <div ref={resultsRef} tabIndex={-1} aria-live="polite" style={{ outline: "none" }}>
        {result && (
          <section className="stack" aria-labelledby="results-title">
            <h2 id="results-title">Your results</h2>
            <Headline result={result} />
            <Verdict result={result} />
            <MeterlineCta result={result} />
            <LeverChart result={result} />
            <LineBreakdown result={result} lines={resultLines} />
            {report ? (
              <SharePanel url={report.url} savingsText={`${formatUsd(result.monthlySavings)}/month`} />
            ) : reportError ? (
              <p className="notice warn">{reportError}</p>
            ) : null}
            <LeadCapture reportId={report?.id ?? null} verdict={result.verdict} />
          </section>
        )}
      </div>
    </div>
  );
}

function LineEditor({
  line,
  index,
  inferred,
  canRemove,
  modelsByProvider,
  onChange,
  onRemove,
}: {
  line: WorkloadLine;
  index: number;
  inferred: IntakeField[];
  canRemove: boolean;
  modelsByProvider: { p: (typeof PROVIDERS)[number]; models: typeof MODELS }[];
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}) {
  const p = `l${index}`;
  const est = (f: IntakeField) => inferred.includes(f);
  const Badge = ({ f }: { f: IntakeField }) => (est(f) ? <span className="badge est">estimated</span> : null);
  const num = (v: string) => (v === "" ? NaN : Number(v));

  return (
    <fieldset className="card line-card" style={{ margin: 0 }}>
      <legend className="sr-only">Workload {index + 1}</legend>
      <div className="line-head">
        <div style={{ flex: 1 }}>
          <label htmlFor={`${p}-label`}>Workload name</label>
          <input id={`${p}-label`} value={line.label} maxLength={80} onChange={(e) => onChange({ label: e.target.value })} />
        </div>
        {canRemove && (
          <button type="button" className="link" onClick={onRemove} aria-label={`Remove ${line.label || `workload ${index + 1}`}`}>
            Remove
          </button>
        )}
      </div>
      <div className="grid">
        <div className={`field ${est("modelId") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-model`}>Current model <Badge f="modelId" /></label>
          <select id={`${p}-model`} value={line.modelId} onChange={(e) => onChange({ modelId: e.target.value })}>
            {modelsByProvider.map(({ p: prov, models }) => (
              <optgroup key={prov.id} label={prov.name}>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}{m.preview ? " (preview)" : ""}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className={`field ${est("taskType") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-task`}>Task type <Badge f="taskType" /></label>
          <select id={`${p}-task`} value={line.taskType} onChange={(e) => onChange({ taskType: e.target.value as WorkloadLine["taskType"] })}>
            {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_LABELS[t]}</option>)}
          </select>
        </div>
        <div className={`field ${est("quality") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-quality`}>Quality needed <Badge f="quality" /></label>
          <select id={`${p}-quality`} value={line.quality} onChange={(e) => onChange({ quality: e.target.value as WorkloadLine["quality"] })}>
            {QUALITY_LEVELS.map((q) => <option key={q} value={q}>{QUALITY_LABELS[q]}</option>)}
          </select>
        </div>
        <div className={`field ${est("requestsPerMonth") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-req`}>Requests per month <Badge f="requestsPerMonth" /></label>
          <input id={`${p}-req`} type="number" inputMode="numeric" min={0} step={1000}
            value={Number.isFinite(line.requestsPerMonth) ? line.requestsPerMonth : ""}
            onChange={(e) => onChange({ requestsPerMonth: num(e.target.value) })} />
          <div className="hint">Count every model call, not every user.</div>
        </div>
        <div className={`field ${est("avgInputTokens") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-in`}>Avg input tokens <Badge f="avgInputTokens" /></label>
          <input id={`${p}-in`} type="number" inputMode="numeric" min={0} step={100}
            value={Number.isFinite(line.avgInputTokens) ? line.avgInputTokens : ""}
            onChange={(e) => onChange({ avgInputTokens: num(e.target.value) })} />
          <div className="hint">Prompt + context. 1 page ≈ 500 tokens.</div>
        </div>
        <div className={`field ${est("avgOutputTokens") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-out`}>Avg output tokens <Badge f="avgOutputTokens" /></label>
          <input id={`${p}-out`} type="number" inputMode="numeric" min={0} step={50}
            value={Number.isFinite(line.avgOutputTokens) ? line.avgOutputTokens : ""}
            onChange={(e) => onChange({ avgOutputTokens: num(e.target.value) })} />
        </div>
        <div className={`field ${est("cachedPrefixShare") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-prefix`}>Repeated prefix (%) <Badge f="cachedPrefixShare" /></label>
          <input id={`${p}-prefix`} type="number" inputMode="numeric" min={0} max={100} step={5}
            value={Number.isFinite(line.cachedPrefixShare) ? Math.round(line.cachedPrefixShare * 100) : ""}
            onChange={(e) => onChange({ cachedPrefixShare: num(e.target.value) / 100 })} />
          <div className="hint">System prompt and shared context that&apos;s the same every call.</div>
        </div>
        <div className={`field ${est("batchableShare") ? "inferred" : ""}`}>
          <label htmlFor={`${p}-batch`}>Can wait 24h (%) <Badge f="batchableShare" /></label>
          <input id={`${p}-batch`} type="number" inputMode="numeric" min={0} max={100} step={5}
            value={Number.isFinite(line.batchableShare) ? Math.round(line.batchableShare * 100) : ""}
            onChange={(e) => onChange({ batchableShare: num(e.target.value) / 100 })} />
          <div className="hint">Nightly jobs, backfills, evals: usually 100%.</div>
        </div>
      </div>
      <div className="row small" style={{ marginTop: 12, gap: 18 }}>
        <label className="check"><input type="checkbox" checked={!!line.alreadyCaching} onChange={(e) => onChange({ alreadyCaching: e.target.checked })} /> We already use prompt caching</label>
        <label className="check"><input type="checkbox" checked={!!line.alreadyBatching} onChange={(e) => onChange({ alreadyBatching: e.target.checked })} /> We already batch what can wait</label>
        <label className="check"><input type="checkbox" checked={!!line.sameProviderOnly} onChange={(e) => onChange({ sameProviderOnly: e.target.checked })} /> Only suggest models from my current provider</label>
      </div>
    </fieldset>
  );
}
