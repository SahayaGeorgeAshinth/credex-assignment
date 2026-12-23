import { leadSchema } from "@/lib/schema";
import { getStore } from "@/lib/server/store";
import { checkRateLimit, clientIp, hashIp } from "@/lib/server/guards";
import { json, readJson } from "@/lib/server/http";
import { siteUrl } from "@/lib/server/ids";
import { sendReportEmail } from "@/lib/server/email";
import { formatUsd } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await readJson(req, 4_000);
  if (!body.ok) return json({ ok: false, message: body.message }, body.status);
  const parsed = leadSchema.safeParse(body.data);
  if (!parsed.success) return json({ ok: false, message: "Please enter a valid email address." }, 400);
  const lead = parsed.data;

  // Honeypot filled: pretend success so bots learn nothing.
  if (lead.website) return json({ ok: true, emailSent: true });

  try {
    const store = getStore();
    const limit = await checkRateLimit(store, "lead", hashIp(clientIp(req.headers)));
    if (!limit.allowed) {
      return json({ ok: false, message: "Too many signups from your network this hour. Try again later." }, 429, {
        "retry-after": String(limit.retryAfterSec),
      });
    }
    const report = await store.getReport(lead.reportId);
    if (!report) return json({ ok: false, message: "We couldn't find that report." }, 404);

    const leadId = await store.saveLead({
      reportId: lead.reportId,
      email: lead.email,
      company: lead.company || null,
      role: lead.role || null,
      spendBand: lead.spendBand || null,
      intent: lead.intent,
    });
    if (leadId === null) return json({ ok: true, emailSent: false, duplicate: true });

    const emailSent = await sendReportEmail({
      to: lead.email,
      reportUrl: `${siteUrl()}/r/${lead.reportId}`,
      monthlySavings: formatUsd(report.result.monthlySavings),
      intent: lead.intent,
    });
    if (emailSent) await store.markLeadEmailed(leadId);
    return json({ ok: true, emailSent });
  } catch (error) {
    console.error("lead failed", error);
    return json({ ok: false, message: "We couldn't save your email right now. Please try again in a minute." }, 503);
  }
}
