import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getStore } from "@/lib/server/store";
import { formatUsd } from "@/lib/format";
import { Headline, LeverChart, LineBreakdown, MeterlineCta, Verdict } from "@/components/ResultsView";
import { LeadCapture } from "@/components/LeadCapture";
import { SharePanel } from "@/components/SharePanel";
import { siteUrl } from "@/lib/server/ids";

export const dynamic = "force-dynamic";

const ID_RE = /^[A-Za-z0-9]{10,16}$/;

const loadReport = cache(async (id: string) => {
  if (!ID_RE.test(id)) return null;
  try {
    return await getStore().getReport(id);
  } catch {
    return null;
  }
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) return { title: "Report not found · TokenTrim" };
  const r = report.result;
  const title =
    r.verdict === "already-efficient"
      ? "This LLM stack is already efficient · TokenTrim"
      : `${formatUsd(r.monthlySavings)}/month in LLM savings found · TokenTrim`;
  const description = `Current spend ${formatUsd(r.currentMonthly)}/mo, optimised ${formatUsd(r.optimisedMonthly)}/mo. Check your own stack in 2 minutes.`;
  const url = `${siteUrl()}/r/${id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "article", siteName: "TokenTrim by Meterline" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false },
  };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) notFound();
  const r = report.result;
  return (
    <div className="container stack" style={{ paddingTop: 12 }}>
      <section>
        <p className="small muted">Shared LLM cost report · created {new Date(report.createdAt).toISOString().slice(0, 10)}</p>
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)", letterSpacing: "-0.02em", margin: "4px 0 16px" }}>
          {r.verdict === "already-efficient"
            ? "This LLM setup is already efficient"
            : `This team could save ${formatUsd(r.annualSavings)} a year on LLM costs`}
        </h1>
        <Headline result={r} />
      </section>
      <Verdict result={r} />
      <MeterlineCta result={r} />
      <LeverChart result={r} />
      <LineBreakdown result={r} lines={report.workload} />
      <section className="card" style={{ textAlign: "center" }}>
        <h2>What would your stack save?</h2>
        <p className="muted">Takes about two minutes. No login.</p>
        <Link className="button primary" href="/">Check my LLM costs</Link>
      </section>
      <SharePanel url={`${siteUrl()}/r/${id}`} savingsText={`${formatUsd(r.monthlySavings)}/month`} />
      <LeadCapture reportId={id} verdict={r.verdict} />
    </div>
  );
}
