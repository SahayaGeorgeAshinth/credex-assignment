import { z } from "zod";
import { calculateReport } from "@/lib/engine/engine";
import { workloadSchema } from "@/lib/schema";
import { getStore } from "@/lib/server/store";
import { checkRateLimit, clientIp, hashIp } from "@/lib/server/guards";
import { json, readJson } from "@/lib/server/http";
import { newReportId, siteUrl } from "@/lib/server/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ lines: workloadSchema });

export async function POST(req: Request) {
  const body = await readJson(req, 20_000);
  if (!body.ok) return json({ ok: false, message: body.message }, body.status);
  const parsed = bodySchema.safeParse(body.data);
  if (!parsed.success) return json({ ok: false, message: "Some workload values are missing or out of range." }, 400);

  // Recalculate on the server: the stored report never trusts numbers sent by the browser.
  const lines = parsed.data.lines.map((l) => ({ ...l, label: l.label.replace(/[<>]/g, "") }));
  const result = calculateReport(lines);

  try {
    const store = getStore();
    const limit = await checkRateLimit(store, "report", hashIp(clientIp(req.headers)));
    if (!limit.allowed) {
      return json({ ok: false, message: "Too many reports from your network this hour. Try again later." }, 429, {
        "retry-after": String(limit.retryAfterSec),
      });
    }
    const id = newReportId();
    await store.saveReport({ id, workload: lines, result });
    return json({ ok: true, id, url: `${siteUrl()}/r/${id}` });
  } catch (error) {
    console.error("report save failed", error);
    return json({ ok: false, message: "We couldn't save a shareable link right now. Your results above are still correct." }, 503);
  }
}
