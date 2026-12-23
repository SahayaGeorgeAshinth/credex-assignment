import { Optimizer } from "@/components/Optimizer";
import { MODELS, PRICING_CHECKED_ON, PROVIDERS } from "@/data/models";

const FAQ = [
  {
    q: "Is my data stored?",
    a: "Your form is saved only in your browser until you calculate. When you calculate, we store the workload numbers and results so your report can have a share link. If you leave your email, it's stored separately and never appears on the public report.",
  },
  {
    q: "How accurate is this?",
    a: `The costs are exact arithmetic on each provider's published list prices (checked ${PRICING_CHECKED_ON}). Your real bill depends on how accurate your token counts are, and on discounts you may already have. Model recommendations rely on public benchmarks by task type, so test a cheaper model on a sample of your own prompts before switching.`,
  },
  {
    q: "Do you use AI to calculate my savings?",
    a: "No. AI is used only to turn your plain-English description into form fields, which you check before anything is calculated. Every number on the results page comes from deterministic code you can read in the source.",
  },
  {
    q: "Why would I switch providers just to save money?",
    a: "You may not want to, and that's fine. Tick 'Only suggest models from my current provider' and we'll only show options you can adopt with a model-name change.",
  },
  {
    q: "Who is Meterline and why is this free?",
    a: "Meterline sells discounted committed API capacity and runs a routing gateway. The tool is free because some teams with large bills will want help capturing the savings. If your savings are small, we'll say so.",
  },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Find out what your LLM bill should be.</h1>
          <p className="sub">
            Describe your workload and see, in seconds, which cheaper models meet your quality bar and which pricing levers
            you&apos;re missing. Free, no login.
          </p>
          <p className="trust">
            {MODELS.length} models from {PROVIDERS.length} providers · official list prices checked {PRICING_CHECKED_ON} · AI never
            touches the math
          </p>
        </div>
      </section>
      <div className="container stack">
        <Optimizer />
        <section className="card faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Questions</h2>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>
      </div>
    </>
  );
}
