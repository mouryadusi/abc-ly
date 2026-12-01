-- 0002 hardening, from the 29 Nov 2026 audit. STATUS: passes `npm run db:test` on local Postgres 16; NOT yet applied to a real Supabase project.
-- 1) updated_at was only set on insert. Keep it current on every update.
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger progress_touch before update on public.progress for each row execute function public.touch_updated_at();
create trigger entitlements_touch before update on public.entitlements for each row execute function public.touch_updated_at();

-- 2) "on delete set null" kept the webhook payload after account deletion. Delete it with the account.
--    (If tax law requires keeping billing records, that needs legal advice and a scrubbed table instead.)
alter table public.billing_events drop constraint if exists billing_events_parent_id_fkey;
alter table public.billing_events add constraint billing_events_parent_id_fkey
  foreign key (parent_id) references auth.users(id) on delete cascade;

-- 3) Bound client-supplied keys.
alter table public.progress add constraint progress_keys_ok
  check (language_code ~ '^[a-z]{2,3}(-[A-Za-z0-9]+)*$' and char_length(char_key) between 1 and 16);
alter table public.handwriting_attempts add constraint attempts_keys_ok
  check (language_code ~ '^[a-z]{2,3}(-[A-Za-z0-9]+)*$' and char_length(char_key) between 1 and 16);

-- 4) Abuse cap on child profiles per parent (plan-based limits are enforced separately, server-side).
create or replace function public.limit_children() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.children where parent_id = new.parent_id) >= 8 then
    raise exception 'child profile limit reached' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger children_limit before insert on public.children for each row execute function public.limit_children();

-- 5) Consent log: who agreed to which document version, and for which child. Append-only for clients.
--    The wording and legal basis of each consent need legal review (COPPA, GDPR, India DPDP).
create table public.consent_records(
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users(id) on delete cascade,
  child_id uuid references public.children(id) on delete cascade,
  kind text not null check (kind in ('privacy_policy','terms','parental_consent')),
  document_version text not null,
  granted_at timestamptz not null default now());
create index on public.consent_records(parent_id);
alter table public.consent_records enable row level security;
create policy consent_select_own on public.consent_records for select to authenticated using (parent_id=auth.uid());
create policy consent_insert_own on public.consent_records for insert to authenticated
  with check (parent_id=auth.uid() and (child_id is null or exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid())));
