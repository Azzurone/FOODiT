-- Shared, server-side ingredient reference cache.
-- Client roles intentionally have no policies; Edge Functions use the service role.
create table if not exists public.ingredient_knowledge (
  normalized_name text primary key,
  display_name text not null,
  knowledge jsonb not null default '{}'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists ingredient_knowledge_updated_at_idx
  on public.ingredient_knowledge (updated_at desc);

alter table public.ingredient_knowledge enable row level security;

comment on table public.ingredient_knowledge is
  'FOODDiT shared ingredient reference cache. Contains externally sourced identity/taxonomy records; not a safety certification.';
