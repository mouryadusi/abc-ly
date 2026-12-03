-- Checks that row-level security cannot be walked around, and that rules hold at the edges.
-- Runs after rls_isolation.sql, on a TEST database only. Every row of the result must show ok = true.
drop table if exists _checks;
create temp table _checks(n serial, name text, ok boolean, detail text);

insert into _checks(name,ok,detail)
select 'Row-level security is on for every public table', count(*)=0, coalesce(string_agg(relname,', '),'')
from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity;

-- TRUNCATE ignores row-level security, so API roles must not hold it (or TRIGGER / REFERENCES).
insert into _checks(name,ok,detail)
select 'API roles cannot truncate, add triggers to or reference any table', count(*)=0, coalesce(string_agg(r||':'||relname||':'||p,', '),'')
from pg_class, unnest(array['anon','authenticated']) r, unnest(array['TRUNCATE','TRIGGER','REFERENCES']) p
where relnamespace='public'::regnamespace and relkind='r' and has_table_privilege(r, pg_class.oid, p);

insert into _checks(name,ok,detail)
select 'Signed-out visitors hold no privilege on any table', count(*)=0, coalesce(string_agg(relname||':'||p,', '),'')
from pg_class, unnest(array['SELECT','INSERT','UPDATE','DELETE']) p
where relnamespace='public'::regnamespace and relkind='r' and has_table_privilege('anon', pg_class.oid, p);

insert into _checks(name,ok,detail)
select 'Signed-in clients hold no privilege on billing events', count(*)=0, coalesce(string_agg(p,', '),'')
from unnest(array['SELECT','INSERT','UPDATE','DELETE']) p where has_table_privilege('authenticated','public.billing_events',p);

insert into _checks(name,ok,detail)
select 'Signed-in clients can only read entitlements', has_table_privilege('authenticated','public.entitlements','SELECT')
 and not (has_table_privilege('authenticated','public.entitlements','INSERT') or has_table_privilege('authenticated','public.entitlements','UPDATE') or has_table_privilege('authenticated','public.entitlements','DELETE')), '';

insert into _checks(name,ok,detail)
select 'Consent records can be added and read, never changed or removed', has_table_privilege('authenticated','public.consent_records','INSERT')
 and not (has_table_privilege('authenticated','public.consent_records','UPDATE') or has_table_privilege('authenticated','public.consent_records','DELETE')), '';

insert into _checks(name,ok,detail)
select 'Every function in public has a fixed search_path', count(*)=0, coalesce(string_agg(proname,', '),'')
from pg_proc where pronamespace='public'::regnamespace and not coalesce(array_to_string(proconfig,',') like '%search_path=%', false);

insert into auth.users(id,email,aud,role) values ('cccccccc-0000-4000-8000-000000000003','family-c@test.invalid','authenticated','authenticated');
do $$ declare ok boolean; t timestamptz; begin
  perform set_config('request.jwt.claims','{"sub":"cccccccc-0000-4000-8000-000000000003","role":"authenticated"}',true);
  perform set_config('request.jwt.claim.sub','cccccccc-0000-4000-8000-000000000003',true);
  set local role authenticated;
  insert into public.children(id,parent_id,display_name,age_band,buddy_colour,daily_limit_minutes) values('cccccccc-1111-4000-8000-000000000003','cccccccc-0000-4000-8000-000000000003','Child C','3-4','leaf',20);
  insert into public.progress(child_id,language_code,char_key,content_version,recognised,updated_at) values('cccccccc-1111-4000-8000-000000000003','ar','ب','v1',2,'2000-01-01');
  update public.progress set traced=true where child_id='cccccccc-1111-4000-8000-000000000003';
  select updated_at into t from public.progress where child_id='cccccccc-1111-4000-8000-000000000003'; reset role;
  insert into _checks(name,ok) values('A signed-in parent can do the ordinary things, and updated_at follows edits', t > now() - interval '1 hour');
  ok:=false; begin set local role authenticated; update public.children set daily_limit_minutes=7 where id='cccccccc-1111-4000-8000-000000000003';
  exception when check_violation then ok:=true; end; reset role;
  insert into _checks(name,ok) values('A daily limit the app does not offer is refused', ok);
  ok:=false; begin set local role authenticated; update public.children set buddy_colour='<script>' where id='cccccccc-1111-4000-8000-000000000003';
  exception when check_violation then ok:=true; end; reset role;
  insert into _checks(name,ok) values('An unknown buddy colour is refused', ok);
  ok:=false; begin set local role authenticated; truncate public.consent_records;
  exception when insufficient_privilege then ok:=true; end; reset role;
  insert into _checks(name,ok) values('Truncating a table is refused', ok);
end $$;
delete from auth.users where id='cccccccc-0000-4000-8000-000000000003';
select n, name, ok, detail from _checks order by n;
