"use client";

import { useState } from "react";
import type { ReportResult } from "@/lib/engine/types";

type Intent = "report" | "call" | "price_alert";

export function LeadCapture({ reportId, verdict }: { reportId: string | null; verdict: ReportResult["verdict"] }) {
  const defaultIntent: Intent = verdict === "already-efficient" ? "price_alert" : verdict === "high" ? "call" : "report";
  const [intent, setIntent] = useState<Intent>(defaultIntent);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reportId) return;
    const form = new FormData(e.currentTarget);
    setStatus("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reportId,
          email: form.get("email"),
          company: form.get("company"),
          role: form.get("role"),
          spendBand: form.get("spendBand"),
          intent,
          website: form.get("website"),
        }),
      });
      const data = (await res.json()) as { ok: boolean; emailSent?: boolean; message?: string };
      if (!data.ok) {
        setStatus("error");
        setMessage(data.message ?? "Something went wrong. Please try again.");
        return;
      }
      setStatus("done");
      setMessage(
        intent === "price_alert"
          ? "You're on the list. We'll email you when prices drop for your stack."
          : intent === "call"
            ? "Thanks. Meterline will reply by email to find a time."
            : data.emailSent
              ? "Sent. Check your inbox for the link to your report."
              : "Saved. Your report link is above; the email couldn't be sent right now.",
      );
    } catch {
      setStatus("error");
      setMessage("We couldn't reach the server. Please try again.");
    }
  }

  const title =
    intent === "price_alert" ? "Tell me when prices drop for my stack" : intent === "call" ? "Talk to Meterline" : "Email me this report";

  return (
    <section className="card" id="save-report" aria-labelledby="lead-title">
      <h2 id="lead-title">{title}</h2>
      <fieldset style={{ border: 0, padding: 0, margin: "0 0 12px" }}>
        <legend className="sr-only">What would you like?</legend>
        <div className="row small">
          {(["report", "call", "price_alert"] as Intent[]).map((v) => (
            <label key={v} className="check">
              <input type="radio" name="intent" value={v} checked={intent === v} onChange={() => setIntent(v)} />
              {v === "report" ? "Email me the report" : v === "call" ? "Book a Meterline call" : "Price-drop alerts"}
            </label>
          ))}
        </div>
      </fieldset>
      {status === "done" ? (
        <p className="notice info" role="status">{message}</p>
      ) : (
        <form onSubmit={onSubmit} noValidate={false}>
          <div className="grid">
            <div>
              <label htmlFor="lead-email">Work email</label>
              <input id="lead-email" name="email" type="email" required autoComplete="email" maxLength={254} />
            </div>
            <div>
              <label htmlFor="lead-company">Company <span className="muted">(optional)</span></label>
              <input id="lead-company" name="company" autoComplete="organization" maxLength={120} />
            </div>
            <div>
              <label htmlFor="lead-role">Role <span className="muted">(optional)</span></label>
              <input id="lead-role" name="role" autoComplete="organization-title" maxLength={80} />
            </div>
            <div>
              <label htmlFor="lead-spend">Monthly LLM spend <span className="muted">(optional)</span></label>
              <select id="lead-spend" name="spendBand" defaultValue="">
                <option value="">Prefer not to say</option>
                <option value="<1k">Under $1k</option>
                <option value="1k-10k">$1k to $10k</option>
                <option value="10k-50k">$10k to $50k</option>
                <option value="50k+">Over $50k</option>
              </select>
            </div>
          </div>
          <div aria-hidden="true" style={{ position: "absolute", left: "-10000px" }}>
            <label htmlFor="lead-website">Website</label>
            <input id="lead-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <p className="small muted">
            Your email and company are never shown on the public report. We use them only to send what you asked for.
          </p>
          <div className="row">
            <button className="button primary" type="submit" disabled={!reportId || status === "sending"}>
              {status === "sending" ? "Sending…" : intent === "call" ? "Request a call" : intent === "price_alert" ? "Notify me" : "Email my report"}
            </button>
            {!reportId && <span className="small muted">Preparing your report link…</span>}
          </div>
          {status === "error" && <p className="notice error" role="alert">{message}</p>}
        </form>
      )}
    </section>
  );
}
