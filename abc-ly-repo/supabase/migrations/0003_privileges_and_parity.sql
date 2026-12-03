-- 0003. STATUS: applied and tested on local Postgres 16 with a stand-in for Supabase auth (npm run db:test).
-- NOT yet applied to a real Supabase project.

-- 1) Least privilege. Supabase grants the API roles every privilege on new tables, including TRUNCATE, which
--    row-level security does not restrict. Row policies stay as they are; this removes what they cannot cover.
revoke all on public.children, public.progress, public.handwriting_attempts, public.entitlements,
  public.billing_events, public.consent_records from anon, authenticated;
grant select, insert, update, delete on public.children, public.progress, public.handwriting_attempts to authenticated;
grant select on public.entitlements to authenticated;
grant select, insert on public.consent_records to authenticated;
-- billing_events: server (service role) only.

-- 2) Functions resolve names only where we say (Supabase's "function search path" advice).
alter function public.touch_updated_at() set search_path = '';
-- Also make the 8-profile cap hold when two requests arrive at once.
create or replace function public.limit_children() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.parent_id::text, 0));
  if (select count(*) from public.children where parent_id = new.parent_id) >= 8 then
    raise exception 'child profile limit reached' using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- 3) Columns for what the app now stores on the device, so a future sync has somewhere to put it.
--    There is no sync client yet.
alter table public.children
  add column buddy_colour text not null default 'indigo' check (buddy_colour in ('indigo','coral','leaf','sky','plum','sun')),
  add column daily_limit_minutes int not null default 0 check (daily_limit_minutes in (0,10,20,30,45));
alter table public.progress add column recognised int not null default 0 check (recognised >= 0);
comment on column public.progress.due_day is 'Day number in the family''s local time zone (days since 1970-01-01).';
