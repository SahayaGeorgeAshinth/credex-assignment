import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container" style={{ padding: "48px 20px" }}>
      <h1>We couldn&apos;t find that report</h1>
      <p className="muted">The link may be mistyped. You can run a fresh check in about two minutes.</p>
      <Link className="button primary" href="/">Check my LLM costs</Link>
    </div>
  );
}
