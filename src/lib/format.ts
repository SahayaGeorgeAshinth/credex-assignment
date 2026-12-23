export function formatUsd(n: number, opts: { cents?: boolean } = {}): string {
  const abs = Math.abs(n);
  const cents = opts.cents ?? abs < 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(n);
}

export function formatCompactUsd(n: number): string {
  if (Math.abs(n) < 10_000) return formatUsd(n);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function formatPct(share: number): string {
  return `${Math.round(share * 100)}%`;
}
