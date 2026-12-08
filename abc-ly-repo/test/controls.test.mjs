import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/progress/store.js';
import { allowedSeconds, timeUp, grantExtra, setPin, checkPin, clearPin, hasPin, MAX_FAILS, LOCK_MS } from '../src/controls/controls.js';
import { addSeconds } from '../src/progress/activity.js';
import { importProfile, parseBackup, MAX_BYTES } from '../src/progress/backup.js';

const mem = () => ({ d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } });
const mk = () => { const s = S.load(mem()); S.createProfile(s, { name: 'Mira', age: '5-6', language: 'en' }, { id: 'p1' }); return s; };
const known = { en: ['A', 'B'], te: ['అ'] };

test('no limit by default; a limit ends the day; extra time is exactly what was granted', () => {
  const s = mk();
  addSeconds(s, 'p1', 1, 100_000);
  assert.equal(allowedSeconds(s, 'p1', 1), Infinity);
  assert.equal(timeUp(s, 'p1', 1), false);
  s.profiles[0].limit = 10;
  assert.equal(timeUp(s, 'p1', 2), false);
  addSeconds(s, 'p1', 2, 600);
  assert.equal(timeUp(s, 'p1', 2), true);
  grantExtra(s, 'p1', 2);
  assert.equal(allowedSeconds(s, 'p1', 2) - 600, 600);
  s.profiles[0].limit = 20; addSeconds(s, 'p1', 3, 5000);
  grantExtra(s, 'p1', 3);
  assert.equal(allowedSeconds(s, 'p1', 3) - 5000, 600, 'works even when far past the limit');
});
test('PIN: only a salted hash is stored; wrong tries lock for a while; right PIN works', async () => {
  const s = mk();
  assert.equal(await setPin(s, '12'), false);
  assert.equal(await setPin(s, 'abcd'), false);
  assert.ok(await setPin(s, '4821'));
  assert.ok(hasPin(s));
  assert.ok(!JSON.stringify(s).includes('4821'));
  assert.equal(await checkPin(s, '4821', 0), 'ok');
  for (let i = 1; i < MAX_FAILS; i++) assert.equal(await checkPin(s, '0000', 1000), 'wrong');
  assert.equal(await checkPin(s, '0000', 1000), 'locked');
  assert.equal(await checkPin(s, '4821', 1001), 'locked');
  assert.equal(await checkPin(s, '4821', 1000 + LOCK_MS), 'ok');
  clearPin(s);
  assert.equal(hasPin(s), false);
});
test('backup: an exported child restores with the same progress and activity', () => {
  const a = mk();
  S.recordAttempt(a, 'p1', 'en', 'A', 1, true, 20);
  a.profiles[0].limit = 20;
  const text = JSON.stringify(S.exportProfile(a, 'p1'));
  const b = S.load(mem()), r = importProfile(b, text, known);
  assert.ok(r.ok);
  assert.deepEqual(b.progress[r.profile.id], a.progress.p1);
  assert.deepEqual(b.activity[r.profile.id], a.activity.p1);
  assert.equal(r.profile.limit, 20);
  assert.equal(importProfile(b, text, known).code, 'err.dupe', 'never silently overwrites a child');
});
test('backup: version 1 files from the earlier app still restore', () => {
  const s = S.load(mem());
  const r = importProfile(s, JSON.stringify({ app: 'ABC LY', exportVersion: 1, profile: { name: 'Old', age: '3-4', language: 'te' }, progress: { te: { 'అ': { seen: 1, tp: 1 } } } }), known);
  assert.ok(r.ok);
  assert.equal(s.progress[r.profile.id].te['అ'].tp, 1);
});
test('backup: hostile or damaged files are rejected or stripped to known fields', () => {
  const s = S.load(mem());
  for (const bad of ['', 'nope', '{}', '[1]', JSON.stringify({ app: 'Other' }), 'x'.repeat(MAX_BYTES + 1)]) assert.equal(parseBackup(bad), null);
  const evil = '{"app":"ABC LY","exportVersion":2,"profile":{"name":"Zed","age":"99","language":"__proto__","buddy":"<img>","limit":7},' +
    '"progress":{"__proto__":{"polluted":1},"en":{"A":{"tp":"yes","i":-4,"tried":1e99,"b":77,"x":"<script>"},"ZZ":{"tp":1},"__proto__":{"tp":1}},"fr":{"a":{}}},"activity":{"abc":{},"5":{"sec":1e12,"letters":[1,"en:A"]}}}';
  const r = importProfile(s, evil, known);
  assert.ok(r.ok);
  assert.equal({}.polluted, undefined);
  const p = s.progress[r.profile.id];
  assert.deepEqual(Object.keys(p), ['en']);
  assert.deepEqual(Object.keys(p.en), ['A']);
  assert.deepEqual(p.en.A, { seen: 0, tp: 1, gp: 0, i: 0, rg: 0, tried: 1_000_000 });
  assert.deepEqual([r.profile.age, r.profile.language, r.profile.limit], ['5-6', 'en', 0]);
  assert.ok(S.BUDDIES.includes(r.profile.buddy));
  assert.deepEqual(s.activity[r.profile.id][5].letters, ['en:A']);
  assert.equal(s.activity[r.profile.id][5].sec, 86_400);
  assert.equal(importProfile(s, evil.replace('Zed', '<b>x'), known).code, 'err.name.symbols');
});

test('an older, cheaper PIN hash is upgraded in place after a correct PIN, and still verifies', async () => {
  const { setPin, checkPin, ITERATIONS } = await import('../src/controls/controls.js');
  const s = {}; await setPin(s, '2468');
  assert.equal(s.lock.iterations, ITERATIONS);
  // simulate a lock saved by an earlier version (120,000 iterations)
  const salt = s.lock.salt, key = await crypto.subtle.importKey('raw', new TextEncoder().encode('2468'), 'PBKDF2', false, ['deriveBits']);
  const old = Buffer.from(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 120_000 }, key, 256)).toString('hex');
  s.lock = { salt, iterations: 120_000, hash: old, fails: 0, until: 0 };
  assert.equal(await checkPin(s, '1111'), 'wrong');
  assert.equal(s.lock.iterations, 120_000, 'a wrong PIN must not upgrade');
  assert.equal(await checkPin(s, '2468'), 'ok');
  assert.equal(s.lock.iterations, ITERATIONS); assert.notEqual(s.lock.salt, salt); assert.notEqual(s.lock.hash, old);
  assert.equal(await checkPin(s, '2468'), 'ok');
});
