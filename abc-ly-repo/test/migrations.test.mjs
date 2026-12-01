import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
// STATIC checks on the SQL text only. They do not run the SQL; nothing here proves isolation works in Postgres.
const dir=new URL('../supabase/migrations/',import.meta.url);
const sql=fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort().map(f=>fs.readFileSync(new URL(f,dir),'utf8')).join('\n');
const tables=[...sql.matchAll(/create table public\.(\w+)/g)].map(m=>m[1]);
test('every public table enables row-level security',()=>{assert.ok(tables.length>=6);
  for(const t of tables) assert.match(sql,new RegExp(`alter table public\\.${t} enable row level security`),t)});
test('billing_events has no client policy',()=>assert.doesNotMatch(sql,/create policy \w+ on public\.billing_events/));
test('no policy is open to anon or public, and each uses auth.uid()',()=>{
  const pol=sql.split(/create policy/).slice(1);assert.ok(pol.length>=5);
  for(const p of pol){assert.doesNotMatch(p.split(';')[0],/\bto (anon|public)\b/);assert.match(p.split(';')[0],/auth\.uid\(\)/)}});
test('deleting a parent removes billing payloads too',()=>assert.match(sql,/billing_events_parent_id_fkey\s+foreign key \(parent_id\) references auth\.users\(id\) on delete cascade/));
// Keeps the (not-yet-run) isolation script from going stale: it must at least touch every table.
test('rls_isolation.sql mentions every public table',()=>{
  const t=fs.readFileSync(new URL('../supabase/tests/rls_isolation.sql',import.meta.url),'utf8');
  for(const name of tables) assert.match(t,new RegExp(`public\\.${name}\\b`),name)});
