-- Run this in your Supabase SQL Editor to enable production Postgres persistence
-- (If omitted or unconfigured, the server automatically falls back to local JSON storage)

create table if not exists aura_orders (
  order_id text primary key,
  customer text not null,
  phone_last_4 text not null,
  item text not null,
  value integer not null,
  payment_method text not null,
  status text not null,
  notes text not null,
  updated_at timestamptz not null default now()
);

create table if not exists aura_calls (
  call_id text primary key,
  customer_intent text not null,
  order_id text,
  customer_verified boolean not null default false,
  resolution_status text not null,
  tools_used jsonb not null default '[]'::jsonb,
  handed_off_to_human boolean not null default false,
  language text not null default 'English',
  customer_sentiment text not null default 'NEUTRAL',
  voice_settings jsonb not null default '{}'::jsonb,
  call_summary text not null,
  duration_seconds integer not null default 0,
  end_reason text,
  handoff jsonb,
  transcript jsonb not null default '[]'::jsonb,
  latency_stats jsonb,
  follow_up_resolved boolean not null default false,
  follow_up_notes text,
  created_at timestamptz not null default now()
);

create table if not exists aura_n8n_logs (
  id text primary key,
  event text not null,
  status text not null,
  http_status integer,
  latency_ms integer not null default 0,
  summary text not null,
  ticket_id text,
  created_at timestamptz not null default now()
);
