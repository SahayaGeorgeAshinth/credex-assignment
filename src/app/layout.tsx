import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { siteUrl } from "@/lib/server/ids";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "TokenTrim: find out what your LLM bill should be",
  description:
    "Describe your LLM workload and see, in seconds, which cheaper models fit your quality bar and which pricing levers you're missing. Free, no login.",
  openGraph: {
    title: "TokenTrim: find out what your LLM bill should be",
    description: "Free LLM cost check: cheaper models that meet your quality bar, caching, batch and routing savings.",
    type: "website",
    siteName: "TokenTrim by Meterline",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b6b4f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site">
          <div className="container">
            <Link href="/" className="brand">Token<span>Trim</span></Link>
            <span className="byline">A free tool by Meterline</span>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site">
          <div className="container">
            <p>
              TokenTrim is a free tool by Meterline (a fictional company for this project). Prices come from each
              provider&apos;s official pricing page; recommendations are estimates, so test a cheaper model on your own
              prompts before switching.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
