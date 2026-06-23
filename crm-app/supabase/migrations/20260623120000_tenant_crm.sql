create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  city text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  block text not null,
  parcel text not null,
  sub_parcel text,
  street text,
  floor text,
  area_sqm numeric(10,2),
  common_property_share numeric(12,8),
  deed_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (project_id, block, parcel, sub_parcel)
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null,
  id_number varchar(9) not null check (id_number ~ '^[0-9]{9}$'),
  phone text,
  email text,
  birth_date date,
  has_disability boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_user_id, id_number)
);

create table if not exists public.tenant_properties (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  property_id uuid not null references public.properties(id) on delete cascade,
  lives_in_property boolean,
  mortgage_status text not null default 'UNKNOWN'
    check (mortgage_status in ('NONE', 'EXISTS', 'UNKNOWN')),
  ownership_type text not null default 'OWNER'
    check (ownership_type in ('OWNER', 'HEIR', 'COMPANY', 'TENANT', 'POWER_OF_ATTORNEY', 'OTHER')),
  ownership_share numeric(12,8),
  agreement_signed boolean not null default false,
  full_signature boolean not null default false,
  signed_at date,
  signing_attorney text,
  signing_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, property_id)
);

create index if not exists block_parcel_idx on public.properties(block, parcel);
create index if not exists properties_project_block_parcel_idx on public.properties(project_id, block, parcel);
create index if not exists tenants_id_number_idx on public.tenants(owner_user_id, id_number);
create index if not exists is_signed_idx on public.tenant_properties(agreement_signed);

alter table public.projects enable row level security;
alter table public.properties enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_properties enable row level security;

create policy "users manage own projects" on public.projects
  for all to authenticated
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

create policy "users manage properties in own projects" on public.properties
  for all to authenticated
  using (exists (
    select 1 from public.projects p
    where p.id = project_id and p.owner_user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.projects p
    where p.id = project_id and p.owner_user_id = auth.uid()
  ));

create policy "users manage own tenants" on public.tenants
  for all to authenticated
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

create policy "users manage links in own projects" on public.tenant_properties
  for all to authenticated
  using (
    exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.owner_user_id = auth.uid()
    )
    and exists (
      select 1 from public.properties pr
      join public.projects p on p.id = pr.project_id
      where pr.id = property_id and p.owner_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.owner_user_id = auth.uid()
    )
    and exists (
      select 1 from public.properties pr
      join public.projects p on p.id = pr.project_id
      where pr.id = property_id and p.owner_user_id = auth.uid()
    )
  );
