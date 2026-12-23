import "server-only";
import postgres from "postgres";
import type { ReportResult, WorkloadLine } from "@/lib/engine/types";

export interface StoredReport {
  id: string;
  createdAt: string;
  workload: WorkloadLine[];
  result: ReportResult;
}

export interface LeadRecord {
  reportId: string;
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  intent: string;
}

export interface Store {
  saveReport(r: Omit<StoredReport, "createdAt">): Promise<void>;
  getReport(id: string): Promise<StoredReport | null>;
  /** Returns the lead id, or null if this exact lead already exists. */
  saveLead(l: LeadRecord): Promise<number | null>;
  markLeadEmailed(id: number): Promise<void>;
  /** Fixed-window counter. Returns the count after this hit. */
  hit(bucket: string, windowStart: Date): Promise<number>;
  /** Atomically adds `usd` to today's spend if the total stays within `capUsd`. */
  reserveSpend(day: string, usd: number, capUsd: number): Promise<boolean>;
  adjustSpend(day: string, deltaUsd: number): Promise<void>;
  spendFor(day: string): Promise<number>;
}

class MemoryStore implements Store {
  private reports = new Map<string, StoredReport>();
  private leads: (LeadRecord & { id: number; emailSent: boolean })[] = [];
  private counters = new Map<string, number>();
  private spend = new Map<string, number>();

  async saveReport(r: Omit<StoredReport, "createdAt">) {
    this.reports.set(r.id, { ...r, createdAt: new Date().toISOString() });
  }
  async getReport(id: string) {
    return this.reports.get(id) ?? null;
  }
  async saveLead(l: LeadRecord) {
    if (this.leads.some((x) => x.reportId === l.reportId && x.email === l.email && x.intent === l.intent)) return null;
    const id = this.leads.length + 1;
    this.leads.push({ ...l, id, emailSent: false });
    return id;
  }
  async markLeadEmailed(id: number) {
    const lead = this.leads.find((x) => x.id === id);
    if (lead) lead.emailSent = true;
  }
  async hit(bucket: string, windowStart: Date) {
    const key = `${bucket}@${windowStart.toISOString()}`;
    const n = (this.counters.get(key) ?? 0) + 1;
    this.counters.set(key, n);
    return n;
  }
  async reserveSpend(day: string, usd: number, capUsd: number) {
    const cur = this.spend.get(day) ?? 0;
    if (cur + usd > capUsd) return false;
    this.spend.set(day, cur + usd);
    return true;
  }
  async adjustSpend(day: string, deltaUsd: number) {
    this.spend.set(day, Math.max(0, (this.spend.get(day) ?? 0) + deltaUsd));
  }
  async spendFor(day: string) {
    return this.spend.get(day) ?? 0;
  }
}

const SCHEMA_SQL = `
create table if not exists reports (id text primary key, created_at timestamptz not null default now(), workload jsonb not null, result jsonb not null, monthly_savings numeric not null, pricing_checked_on date not null);
create table if not exists leads (id bigserial primary key, created_at timestamptz not null default now(), report_id text not null references reports(id) on delete cascade, email text not null, company text, role text, spend_band text, intent text not null, email_sent boolean not null default false, unique (report_id, email, intent));
create table if not exists rate_limits (bucket text not null, window_start timestamptz not null, count integer not null, primary key (bucket, window_start));
create table if not exists llm_spend (day date primary key, usd numeric(12, 6) not null default 0);
`;

class PostgresStore implements Store {
  private sql: postgres.Sql;
  private ready: Promise<void> | null = null;

  constructor(url: string) {
    // Small pool: serverless functions each hold their own connections.
    this.sql = postgres(url, { max: 3, idle_timeout: 20, connect_timeout: 10, prepare: false });
  }

  private ensure() {
    this.ready ??= this.sql.unsafe(SCHEMA_SQL).then(() => undefined);
    return this.ready;
  }

  async saveReport(r: Omit<StoredReport, "createdAt">) {
    await this.ensure();
    await this.sql`insert into reports (id, workload, result, monthly_savings, pricing_checked_on)
      values (${r.id}, ${this.sql.json(r.workload as never)}, ${this.sql.json(r.result as never)}, ${r.result.monthlySavings}, ${r.result.pricingCheckedOn})`;
  }
  async getReport(id: string) {
    await this.ensure();
    const rows = await this.sql<{ id: string; created_at: Date; workload: WorkloadLine[]; result: ReportResult }[]>`
      select id, created_at, workload, result from reports where id = ${id}`;
    const row = rows[0];
    return row ? { id: row.id, createdAt: row.created_at.toISOString(), workload: row.workload, result: row.result } : null;
  }
  async saveLead(l: LeadRecord) {
    await this.ensure();
    const rows = await this.sql<{ id: string }[]>`
      insert into leads (report_id, email, company, role, spend_band, intent)
      values (${l.reportId}, ${l.email}, ${l.company}, ${l.role}, ${l.spendBand}, ${l.intent})
      on conflict (report_id, email, intent) do nothing returning id`;
    return rows[0] ? Number(rows[0].id) : null;
  }
  async markLeadEmailed(id: number) {
    await this.sql`update leads set email_sent = true where id = ${id}`;
  }
  async hit(bucket: string, windowStart: Date) {
    await this.ensure();
    const rows = await this.sql<{ count: number }[]>`
      insert into rate_limits (bucket, window_start, count) values (${bucket}, ${windowStart}, 1)
      on conflict (bucket, window_start) do update set count = rate_limits.count + 1 returning count`;
    if (Math.random() < 0.01) {
      await this.sql`delete from rate_limits where window_start < now() - interval '2 days'`;
    }
    return rows[0]!.count;
  }
  async reserveSpend(day: string, usd: number, capUsd: number) {
    await this.ensure();
    await this.sql`insert into llm_spend (day, usd) values (${day}, 0) on conflict (day) do nothing`;
    const rows = await this.sql`update llm_spend set usd = usd + ${usd}
      where day = ${day} and usd + ${usd} <= ${capUsd} returning usd`;
    return rows.length === 1;
  }
  async adjustSpend(day: string, deltaUsd: number) {
    await this.sql`update llm_spend set usd = greatest(0, usd + ${deltaUsd}) where day = ${day}`;
  }
  async spendFor(day: string) {
    await this.ensure();
    const rows = await this.sql<{ usd: string }[]>`select usd from llm_spend where day = ${day}`;
    return rows[0] ? Number(rows[0].usd) : 0;
  }
}

let store: Store | null = null;

export function getStore(): Store {
  if (!store) {
    const url = process.env.DATABASE_URL?.trim();
    if (!url && process.env.NODE_ENV === "production" && process.env.ALLOW_MEMORY_STORE !== "1") {
      throw new Error("DATABASE_URL is not set. Reports and leads need a real database in production.");
    }
    store = url ? new PostgresStore(url) : new MemoryStore();
  }
  return store;
}

/** Test hook. */
export function createMemoryStore(): Store {
  return new MemoryStore();
}
