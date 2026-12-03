-- ABC LY initial schema (Postgres / Supabase). STATUS: passes `npm run db:test` on local Postgres 16; NOT yet applied to a real Supabase project.
-- Rules: parents own children; children own progress; content is read-only to clients; billing is server-only.
create table public.children(
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  age_band text not null check (age_band in ('3-4','5-6','7-8')),   -- band, not birth date (data minimisation)
  created_at timestamptz not null default now());
create index on public.children(parent_id);

create table public.progress(
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  language_code text not null, char_key text not null,
  seen boolean not null default false, traced boolean not null default false, guided boolean not null default false,
  memory_passes int not null default 0 check (memory_passes>=0), tries int not null default 0 check (tries>=0),
  box int not null default 0 check (box between 0 and 5), due_day int,           -- Leitner box, day number (UTC)
  content_version text not null, updated_at timestamptz not null default now(),
  unique(child_id,language_code,char_key));      -- one row per letter: prevents duplicates on re-sync

create table public.handwriting_attempts(
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  language_code text not null, char_key text not null, stage text not null check (stage in ('trace','guided','memory')),
  passed boolean not null, client_attempt_id uuid not null, created_at timestamptz not null default now(),
  unique(child_id,client_attempt_id));           -- idempotent offline sync

create table public.entitlements(
  parent_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','premium')), expires_at timestamptz, updated_at timestamptz not null default now());
create table public.billing_events(                -- written only by the server (service role), never by clients
  provider_event_id text primary key,              -- duplicate webhooks hit this key and are ignored
  parent_id uuid references auth.users(id) on delete set null, payload jsonb not null, received_at timestamptz not null default now());

alter table public.children enable row level security;
alter table public.progress enable row level security;
alter table public.handwriting_attempts enable row level security;
alter table public.entitlements enable row level security;
alter table public.billing_events enable row level security;   -- no policies = no client access

create policy children_own on public.children for all to authenticated
  using (parent_id=auth.uid()) with check (parent_id=auth.uid());
create policy progress_own on public.progress for all to authenticated
  using (exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid()))
  with check (exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid()));
create policy attempts_own on public.handwriting_attempts for all to authenticated
  using (exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid()))
  with check (exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid()));
create policy entitlements_read_own on public.entitlements for select to authenticated using (parent_id=auth.uid());
-- Deleting a parent's auth user cascades to children, progress, attempts and entitlements.
