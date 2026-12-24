"use client";

import { useState } from "react";

export function SharePanel({ url, savingsText }: { url: string; savingsText: string }) {
  const [copied, setCopied] = useState(false);
  const efficient = /^\$0(\.00)?\b/.test(savingsText);
  const text = efficient
    ? "TokenTrim says our LLM setup is already efficient. Check yours:"
    : `TokenTrim says my team could save ${savingsText} on LLM costs. Check yours:`;
  return (
    <section className="card" aria-labelledby="share-title">
      <h2 id="share-title">Share this report</h2>
      <p className="small muted">The public link shows models, volumes and savings. It never shows your email or company.</p>
      <div className="row">
        <input aria-label="Report link" readOnly value={url} onFocus={(e) => e.currentTarget.select()} style={{ flex: "1 1 260px" }} />
        <button
          type="button"
          className="button secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <a
          className="button secondary"
          target="_blank"
          rel="noopener noreferrer"
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
        >
          Post on X
        </a>
        <a
          className="button secondary"
          target="_blank"
          rel="noopener noreferrer"
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        >
          Share on LinkedIn
        </a>
      </div>
      <span className="sr-only" aria-live="polite">{copied ? "Link copied" : ""}</span>
    </section>
  );
}
