-- TokenTrim schema. The app also creates these tables on first use (see src/lib/server/store.ts).

-- Public reports. Never holds email, company or anything personal.
create table if not exists reports (
  id text primary key,
  created_at timestamptz not null default now(),
  workload jsonb not null,
  result jsonb not null,
  monthly_savings numeric not null,
  pricing_checked_on date not null
);

-- Leads: the only table with personal data. Linked to a report, never shown publicly.
create table if not exists leads (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  report_id text not null references reports(id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null,
  email_sent boolean not null default false,
  unique (report_id, email, intent)
);

-- Fixed-window rate limits keyed by "<route>:<sha256(ip + salt)>".
create table if not exists rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  count integer not null,
  primary key (bucket, window_start)
);

-- Running LLM spend per UTC day, used for the hard daily cap.
create table if not exists llm_spend (
  day date primary key,
  usd numeric(12, 6) not null default 0
);
