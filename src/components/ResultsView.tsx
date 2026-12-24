import { getModel, PRICING_CHECKED_ON } from "@/data/models";
import { TASK_LABELS, TIER_LABELS, type LeverKey, type ReportResult, type WorkloadLine } from "@/lib/engine/types";
import { formatNumber, formatPct, formatUsd } from "@/lib/format";

const LEVER_LABELS: Record<LeverKey, string> = {
  downgrade: "Model switch",
  routing: "Routing",
  caching: "Caching",
  batch: "Batch",
};
const LEVER_COLORS: Record<LeverKey, string> = {
  downgrade: "var(--lever-downgrade)",
  routing: "var(--lever-routing)",
  caching: "var(--lever-caching)",
  batch: "var(--lever-batch)",
};
const ORDER: LeverKey[] = ["downgrade", "routing", "caching", "batch"];

function modelName(id: string | null): string {
  if (!id) return "";
  return getModel(id)?.name ?? id;
}

export function Headline({ result }: { result: ReportResult }) {
  return (
    <div className="headline" role="group" aria-label="Headline numbers">
      <div className="stat">
        <div className="label">You spend today</div>
        <div className="value">{formatUsd(result.currentMonthly)}<span className="small muted">/mo</span></div>
      </div>
      <div className="stat">
        <div className="label">Optimised spend</div>
        <div className="value">{formatUsd(result.optimisedMonthly)}<span className="small muted">/mo</span></div>
      </div>
      <div className="stat good">
        <div className="label">Annual savings</div>
        <div className="value">{formatUsd(result.annualSavings)}</div>
      </div>
    </div>
  );
}

export function LeverChart({ result }: { result: ReportResult }) {
  const total = result.monthlySavings;
  const max = Math.max(...ORDER.map((k) => result.leverTotals[k]), 0.000001);
  return (
    <figure className="card" style={{ margin: 0 }}>
      <h3>Where the savings come from</h3>
      <p className="small muted">
        Monthly savings per lever, applied in this order: model switch, routing, caching, batch. Each lever is measured on
        what&apos;s left after the one before, so nothing is counted twice.
      </p>
      <div className="bars" role="list">
        {ORDER.map((k) => {
          const v = result.leverTotals[k];
          return (
            <div className="bar-row" role="listitem" key={k}>
              <span>{LEVER_LABELS[k]}</span>
              <div className="bar-track" aria-hidden="true">
                <div className="bar-fill" style={{ width: `${(v / max) * 100}%`, background: LEVER_COLORS[k] }} />
              </div>
              <span className="amt">
                {formatUsd(v)}
                <span className="sr-only"> per month{total > 0 ? `, ${formatPct(v / total)} of savings` : ""}</span>
              </span>
            </div>
          );
        })}
      </div>
      {result.meterlineMonthlySavings > 0.5 && (
        <p className="small" style={{ marginTop: 12 }}>
          On top of this, Meterline committed capacity (assumed flat 20% off list price, on traffic that isn&apos;t
          batched) would save about <strong>{formatUsd(result.meterlineMonthlySavings)}/mo</strong> more.
        </p>
      )}
    </figure>
  );
}

export function Verdict({ result }: { result: ReportResult }) {
  if (result.verdict === "already-efficient") {
    return (
      <div className="notice info" role="status">
        <strong>Your setup is already efficient.</strong>{" "}
        {result.monthlySavings < 0.01
          ? "We couldn't find a cheaper setup that meets your quality bar."
          : `The most we can find is ${formatUsd(result.monthlySavings)}/month, which is likely not worth a migration.`}{" "}
        We&apos;d rather tell you that than invent savings. Want a heads-up when prices drop for your stack? Leave your
        email below.
      </div>
    );
  }
  return null;
}

export function LineBreakdown({ result, lines }: { result: ReportResult; lines: WorkloadLine[] }) {
  return (
    <div className="stack">
      {result.lines.map((r) => {
        const input = lines.find((l) => l.id === r.lineId);
        return (
          <article className="card line-card" key={r.lineId} aria-labelledby={`h-${r.lineId}`}>
            <div className="line-head">
              <h3 id={`h-${r.lineId}`}>{r.label || "Workload"}</h3>
              <strong style={{ color: "var(--accent-strong)" }}>
                {r.savings >= 0.01 ? `Save ${formatUsd(r.savings)}/mo` : "No change needed"}
              </strong>
            </div>
            {input && (
              <p className="small muted" style={{ marginTop: -6 }}>
                {TASK_LABELS[input.taskType]} · {formatNumber(input.requestsPerMonth)} requests/mo ·{" "}
                {formatNumber(input.avgInputTokens)} in / {formatNumber(input.avgOutputTokens)} out tokens
              </p>
            )}
            {r.savings >= 0.01 ? (
              <div className="flow">
                <span>{modelName(r.currentModelId)} · {formatUsd(r.currentCost)}/mo</span>
                <span className="arrow" aria-hidden="true">→</span>
                <span className="sr-only">changes to</span>
                <span>
                  {modelName(r.recommendedModelId)}
                  {r.routingTargetId ? ` + ${formatPct(r.routingShare)} routed to ${modelName(r.routingTargetId)}` : ""} ·{" "}
                  {formatUsd(r.optimisedCost)}/mo
                </span>
              </div>
            ) : (
              <div className="flow">
                <span>Stays on {modelName(r.currentModelId)} · {formatUsd(r.currentCost)}/mo</span>
              </div>
            )}
            <p style={{ margin: "8px 0 0" }}>{r.reason}</p>
            {r.warnings.map((w) => (
              <p className="notice warn small" key={w} style={{ marginTop: 8 }}>{w}</p>
            ))}
            <ol className="steps" aria-label="Levers in the order applied">
              {r.steps.map((s, i) => (
                <li key={s.lever} className={s.applied ? "" : "off"}>
                  <span className="num">{i + 1}</span>
                  <span><strong>{LEVER_LABELS[s.lever]}:</strong> {s.detail}</span>
                  <span className="save">{s.applied ? `−${formatUsd(s.savings)}` : "—"}</span>
                </li>
              ))}
            </ol>
            <details style={{ marginTop: 10 }}>
              <summary className="small" style={{ fontWeight: 700, cursor: "pointer" }}>Top 3 model options for this line</summary>
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Cheapest models that meet your quality bar, with caching and batch applied</caption>
                  <thead>
                    <tr><th>Model</th><th>Quality tier</th><th className="num">Cost/mo</th><th>Trade-off</th></tr>
                  </thead>
                  <tbody>
                    {r.options.map((o) => (
                      <tr key={o.modelId}>
                        <td>{modelName(o.modelId)}</td>
                        <td><span className={`badge tier${o.tier}`}>{TIER_LABELS[o.tier]}</span></td>
                        <td className="num">{formatUsd(o.monthlyCost)}</td>
                        <td className="small">{o.tradeOff}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </article>
        );
      })}
      <p className="small muted">
        Prices checked {PRICING_CHECKED_ON} on each provider&apos;s official pricing page. Quality tiers are per task type and
        backed by public benchmarks; see MODEL_TIERS.md in the source.
      </p>
    </div>
  );
}

export function MeterlineCta({ result }: { result: ReportResult }) {
  if (result.verdict !== "high") return null;
  return (
    <section className="cta-meterline" aria-labelledby="ml-cta">
      <h3 id="ml-cta">You could save {formatUsd(result.monthlySavings)} a month. Meterline can capture more of it.</h3>
      <p>
        Meterline runs the routing for you and sells committed capacity at a discount, worth about another{" "}
        {formatUsd(result.meterlineMonthlySavings)}/month on your workload. A 20-minute call is enough to tell whether
        it fits.
      </p>
      <a className="button primary" href="#save-report">Book a call with Meterline</a>
    </section>
  );
}
