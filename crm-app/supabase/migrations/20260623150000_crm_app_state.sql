create table if not exists public.crm_app_state (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.crm_app_state enable row level security;

-- No public policies on purpose.
-- The production API reads/writes this table with SUPABASE_SECRET_KEY only.
