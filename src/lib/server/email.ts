import "server-only";

export interface ReportEmail {
  to: string;
  reportUrl: string;
  monthlySavings: string;
  intent: string;
}

/** Sends the transactional email through Resend's REST API. Returns false when email is not configured or fails. */
export async function sendReportEmail(e: ReportEmail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!key || !from) return false;

  const subject =
    e.intent === "price_alert"
      ? "You're on the TokenTrim price-drop list"
      : `Your LLM cost report: ${e.monthlySavings}/month in possible savings`;
  const intro =
    e.intent === "price_alert"
      ? "We'll email you when a provider cuts prices for a model in your stack."
      : e.intent === "call"
        ? "Thanks for asking about Meterline. Someone from the team will reply to this email to find a time."
        : "Here's the link to your report. It stays live, so you can share it with your team.";
  const text = `${intro}\n\nYour report: ${e.reportUrl}\n\nTokenTrim is a free tool by Meterline. Reply to this email if anything looks wrong.`;
  const html = `<p>${intro}</p><p><a href="${e.reportUrl}">Open your report</a></p><p style="color:#666">TokenTrim is a free tool by Meterline. Reply to this email if anything looks wrong.</p>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [e.to], subject, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
