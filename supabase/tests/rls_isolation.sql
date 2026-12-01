-- ABC LY: two-family data isolation test.
-- STATUS: passes on local Postgres 16 with a stand-in for Supabase auth (`npm run db:test`). NOT yet run on a real
-- Supabase project, which is the test that counts.
-- HOW: on a TEST Supabase project (never production), run every file in supabase/migrations in order in the SQL Editor,
--      then paste this whole file and run it. The last result table must show every row ok = true.
-- It creates two throw-away parents, impersonates each one the way Supabase does (role + JWT claims), tries to break
-- the rules, then deletes everything it made. If creating users fails, make two users in Authentication > Users
-- and replace the two UUIDs below.

drop table if exists _results;
create temp table _results(n serial, name text, ok boolean, detail text);
delete from auth.users where id in ('aaaaaaaa-0000-4000-8000-000000000001','bbbbbbbb-0000-4000-8000-000000000002');

insert into auth.users(id, email, aud, role) values
 ('aaaaaaaa-0000-4000-8000-000000000001','family-a@test.invalid','authenticated','authenticated'),
 ('bbbbbbbb-0000-4000-8000-000000000002','family-b@test.invalid','authenticated','authenticated');
insert into public.children(id,parent_id,display_name,age_band) values
 ('aaaaaaaa-1111-4000-8000-000000000001','aaaaaaaa-0000-4000-8000-000000000001','Child A','5-6'),
 ('bbbbbbbb-1111-4000-8000-000000000002','bbbbbbbb-0000-4000-8000-000000000002','Child B','5-6');
insert into public.progress(child_id,language_code,char_key,content_version) values
 ('aaaaaaaa-1111-4000-8000-000000000001','te','అ','v1'),('bbbbbbbb-1111-4000-8000-000000000002','te','అ','v1');
insert into public.entitlements(parent_id,plan) values
 ('aaaaaaaa-0000-4000-8000-000000000001','premium'),('bbbbbbbb-0000-4000-8000-000000000002','free');
insert into public.billing_events(provider_event_id,parent_id,payload) values
 ('evt_test_a','aaaaaaaa-0000-4000-8000-000000000001','{}'),('evt_test_b','bbbbbbbb-0000-4000-8000-000000000002','{}');
insert into public.handwriting_attempts(child_id,language_code,char_key,stage,passed,client_attempt_id) values
 ('bbbbbbbb-1111-4000-8000-000000000002','te','అ','trace',true,'bbbbbbbb-2222-4000-8000-000000000002');

-- Each block: switch to family A as a signed-in user, try something, switch back, record the outcome.
do $$ declare n int; begin
  perform set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
  perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);
  set local role authenticated;
  select count(*) into n from public.children; reset role;
  insert into _results(name,ok,detail) values('A sees only their own child',n=1,'saw '||n);
end $$;

do $$ declare n int; begin
  perform set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
  perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);
  set local role authenticated;
  select count(*) into n from public.progress where child_id='bbbbbbbb-1111-4000-8000-000000000002'; reset role;
  insert into _results(name,ok,detail) values('A cannot read B''s progress',n=0,'saw '||n);
  set local role authenticated;
  select count(*) into n from public.handwriting_attempts where child_id='bbbbbbbb-1111-4000-8000-000000000002'; reset role;
  insert into _results(name,ok,detail) values('A cannot read B''s handwriting attempts',n=0,'saw '||n);
  -- "No rows" and "permission denied" are both a refusal (0003 removes the privilege altogether).
  begin set local role authenticated; select count(*) into n from public.billing_events;
  exception when insufficient_privilege then n:=0; end; reset role;
  insert into _results(name,ok,detail) values('A cannot read any billing events',n=0,'saw '||n);
  set local role authenticated;
  select count(*) into n from public.entitlements; reset role;
  insert into _results(name,ok,detail) values('A sees only their own entitlement',n=1,'saw '||n);
end $$;

do $$ declare n int; begin
  perform set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
  perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);
  set local role authenticated;
  update public.children set display_name='hacked' where id='bbbbbbbb-1111-4000-8000-000000000002';
  get diagnostics n = row_count; reset role;
  insert into _results(name,ok,detail) values('A cannot rename B''s child (0 rows changed)',n=0,'changed '||n);
  begin set local role authenticated;
    update public.entitlements set plan='premium' where parent_id='bbbbbbbb-0000-4000-8000-000000000002';
    get diagnostics n = row_count;
  exception when insufficient_privilege then n:=0; end; reset role;
  insert into _results(name,ok,detail) values('A cannot upgrade B''s plan (0 rows changed)',n=0,'changed '||n);
  begin set local role authenticated;
    update public.entitlements set plan='premium' where parent_id='aaaaaaaa-0000-4000-8000-000000000001';
    get diagnostics n = row_count;
  exception when insufficient_privilege then n:=0; end; reset role;
  insert into _results(name,ok,detail) values('A cannot edit their own entitlement (0 rows changed)',n=0,'changed '||n);
end $$;

-- Writes that must be REFUSED with an error. blocked = true means the database said no.
do $$ declare blocked boolean; begin
  perform set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
  perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);

  blocked:=false; begin set local role authenticated;
    insert into public.children(parent_id,display_name,age_band) values('bbbbbbbb-0000-4000-8000-000000000002','x','5-6');
  exception when others then blocked:=true; end; reset role;
  insert into _results(name,ok) values('A cannot create a child under B',blocked);

  blocked:=false; begin set local role authenticated;
    insert into public.progress(child_id,language_code,char_key,content_version) values('bbbbbbbb-1111-4000-8000-000000000002','te','ఆ','v1');
  exception when others then blocked:=true; end; reset role;
  insert into _results(name,ok) values('A cannot write progress for B''s child',blocked);

  blocked:=false; begin set local role authenticated;
    update public.progress set child_id='bbbbbbbb-1111-4000-8000-000000000002' where child_id='aaaaaaaa-1111-4000-8000-000000000001';
  exception when others then blocked:=true; end; reset role;
  insert into _results(name,ok) values('A cannot move own progress onto B''s child',blocked);

  blocked:=false; begin set local role authenticated;
    insert into public.entitlements(parent_id,plan) values('aaaaaaaa-0000-4000-8000-000000000001','premium');
  exception when others then blocked:=true; end; reset role;
  insert into _results(name,ok) values('A cannot insert an entitlement',blocked);

  blocked:=false; begin set local role authenticated;
    insert into public.billing_events(provider_event_id,payload) values('evt_forged','{}');
  exception when others then blocked:=true; end; reset role;
  insert into _results(name,ok) values('A cannot write billing events',blocked);

  blocked:=false; begin set local role authenticated;
    insert into public.consent_records(parent_id,child_id,kind,document_version) values('aaaaaaaa-0000-4000-8000-000000000001','bbbbbbbb-1111-4000-8000-000000000002','parental_consent','v1');
  exception when others then blocked:=true; end; reset role;
  insert into _results(name,ok) values('A cannot record consent for B''s child',blocked);
end $$;

-- Rules from migration 0002 and data-integrity rules.
do $$ declare blocked boolean; n int; i int; begin
  perform set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
  perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);

  blocked:=false; begin set local role authenticated;
    insert into public.progress(child_id,language_code,char_key,content_version) values('aaaaaaaa-1111-4000-8000-000000000001','te','అ','v1');
  exception when unique_violation then blocked:=true; when others then null; end; reset role;
  insert into _results(name,ok) values('Duplicate progress row for same letter is refused',blocked);

  set local role authenticated;
  insert into public.handwriting_attempts(child_id,language_code,char_key,stage,passed,client_attempt_id) values('aaaaaaaa-1111-4000-8000-000000000001','te','అ','trace',true,'aaaaaaaa-2222-4000-8000-000000000001');
  reset role;
  blocked:=false; begin set local role authenticated;
    insert into public.handwriting_attempts(child_id,language_code,char_key,stage,passed,client_attempt_id) values('aaaaaaaa-1111-4000-8000-000000000001','te','అ','trace',true,'aaaaaaaa-2222-4000-8000-000000000001');
  exception when unique_violation then blocked:=true; when others then null; end; reset role;
  insert into _results(name,ok) values('Re-sent offline attempt (same client id) is refused, not duplicated',blocked);

  blocked:=false; begin set local role authenticated;
    insert into public.progress(child_id,language_code,char_key,content_version) values('aaaaaaaa-1111-4000-8000-000000000001','EN!!','x','v1');
  exception when check_violation then blocked:=true; when others then null; end; reset role;
  insert into _results(name,ok) values('Malformed language code is refused',blocked);

  blocked:=false; begin set local role authenticated;
    for i in 1..8 loop
      insert into public.children(parent_id,display_name,age_band) values('aaaaaaaa-0000-4000-8000-000000000001','extra '||i,'5-6');
    end loop;
  exception when check_violation then blocked:=true; when others then null; end; reset role;
  insert into _results(name,ok) values('More than 8 child profiles per parent is refused',blocked);

  set local role authenticated;
  insert into public.consent_records(parent_id,kind,document_version) values('aaaaaaaa-0000-4000-8000-000000000001','privacy_policy','v1');
  reset role;
  begin set local role authenticated;
    update public.consent_records set document_version='v0' where parent_id='aaaaaaaa-0000-4000-8000-000000000001';
    get diagnostics n = row_count;
  exception when insufficient_privilege then n:=0; end; reset role;
  insert into _results(name,ok,detail) values('Own consent can be recorded but not edited afterwards',n=0,'edited '||n);
end $$;

do $$ declare n int; begin
  set local role anon;
  select count(*) into n from public.children; reset role;
  insert into _results(name,ok,detail) values('Signed-out visitor sees no children',n=0,'saw '||n);
exception when insufficient_privilege then reset role;
  insert into _results(name,ok,detail) values('Signed-out visitor sees no children',true,'permission denied');
end $$;

-- Account deletion: removing parent A must remove everything of A and nothing of B.
delete from auth.users where id='aaaaaaaa-0000-4000-8000-000000000001';
insert into _results(name,ok,detail)
select 'Deleting parent A removes all of A''s rows (children, progress, attempts, entitlement, billing, consent)',
  (select count(*) from public.children where parent_id='aaaaaaaa-0000-4000-8000-000000000001')
 +(select count(*) from public.progress where child_id='aaaaaaaa-1111-4000-8000-000000000001')
 +(select count(*) from public.handwriting_attempts where child_id='aaaaaaaa-1111-4000-8000-000000000001')
 +(select count(*) from public.entitlements where parent_id='aaaaaaaa-0000-4000-8000-000000000001')
 +(select count(*) from public.billing_events where parent_id='aaaaaaaa-0000-4000-8000-000000000001')
 +(select count(*) from public.consent_records where parent_id='aaaaaaaa-0000-4000-8000-000000000001') = 0, null;
insert into _results(name,ok,detail)
select 'Deleting parent A leaves B''s data intact',
  (select count(*) from public.children where parent_id='bbbbbbbb-0000-4000-8000-000000000002')=1
 and (select count(*) from public.progress where child_id='bbbbbbbb-1111-4000-8000-000000000002')=1, null;

delete from auth.users where id='bbbbbbbb-0000-4000-8000-000000000002';   -- clean up
select n, name, ok, detail from _results order by n;
