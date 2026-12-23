import { ImageResponse } from "next/og";
import { getStore } from "@/lib/server/store";
import { formatUsd } from "@/lib/format";
import { getModel } from "@/data/models";

export const runtime = "nodejs";
export const alt = "LLM cost report from TokenTrim";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let report = null;
  if (/^[A-Za-z0-9]{10,16}$/.test(id)) {
    try {
      report = await getStore().getReport(id);
    } catch {
      report = null;
    }
  }
  const r = report?.result;
  const efficient = !r || r.verdict === "already-efficient";
  const headline = !r ? "Find out what your LLM bill should be" : efficient ? "Already efficient" : `${formatUsd(r.annualSavings)} a year`;
  const sub = !r
    ? "Free LLM cost check by Meterline"
    : efficient
      ? `Spending ${formatUsd(r.currentMonthly)}/mo, and there's little left to cut.`
      : `in LLM savings found: ${formatUsd(r.currentMonthly)}/mo down to ${formatUsd(r.optimisedMonthly)}/mo`;
  const models = r ? [...new Set(r.lines.map((l) => getModel(l.currentModelId)?.name ?? l.currentModelId))].slice(0, 3).join(" · ") : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#10251d", color: "#fff", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>
          Token<span style={{ color: "#3ed39a" }}>Trim</span>
          <span style={{ marginLeft: 16, fontSize: 26, fontWeight: 400, color: "#9fc3b4" }}>LLM cost report</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -3, color: efficient ? "#fff" : "#3ed39a" }}>{headline}</div>
          <div style={{ fontSize: 36, color: "#cfe3da", marginTop: 8 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9fc3b4" }}>
          <span>{models}</span>
          <span>Check yours free · by Meterline</span>
        </div>
      </div>
    ),
    size,
  );
}
