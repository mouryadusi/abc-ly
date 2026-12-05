import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../src/progress/store.js';
const mem = (o = {}) => ({ d: { ...o }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } });
const withChild = (st, name = 'Mira') => { const s = S.load(st); S.createProfile(s, { name, age: '5-6', language: 'te' }, { id: name }); return s; };
test.beforeEach(() => S.resetForTests());

test('a damaged main copy is restored from the previous good copy and reported', () => {
  const st = mem(), s = withChild(st); S.save(st, s); S.createProfile(s, { name: 'Ravi', age: '3-4', language: 'en' }, { id: 'Ravi' }); S.save(st, s);
  st.d[S.KEY] = '{"v":2,"profiles":[';                      // power loss mid-write
  const r = S.load(st); assert.equal(S.loadStatus, 'restored'); assert.deepEqual(r.profiles.map(p => p.name), ['Mira']);
  assert.equal(st.d[S.CORRUPT_KEY], '{"v":2,"profiles":[', 'the damaged text is kept, not discarded');
});
test('when nothing is readable the state is fresh, flagged as lost, and the damaged copy is kept', () => {
  const st = mem({ [S.KEY]: 'garbage' }), s = S.load(st);
  assert.equal(S.loadStatus, 'lost'); assert.deepEqual(s.profiles, []); assert.equal(st.d[S.CORRUPT_KEY], 'garbage');
});
test('structurally wrong data (array, null, missing progress) is treated as damaged', () => {
  for (const bad of ['[]', 'null', '{"v":2,"profiles":[]}', '{"v":1,"profiles":[]}', '"x"']) { S.resetForTests(); S.load(mem({ [S.KEY]: bad })); assert.equal(S.loadStatus, 'lost', bad); }
});
test('data written by a newer app is never overwritten', () => {
  const newer = JSON.stringify({ v: 3, profiles: [{ name: 'Z' }] }), st = mem({ [S.KEY]: newer }), s = S.load(st);
  assert.equal(S.loadStatus, 'newer'); assert.equal(S.save(st, s), false); assert.equal(st.d[S.KEY], newer);
});
test('a normal load reports ok, an empty one reports fresh', () => {
  S.load(mem()); assert.equal(S.loadStatus, 'fresh'); const st = mem(); S.save(st, withChild(st)); S.load(st); assert.equal(S.loadStatus, 'ok');
});
test('a failing backup write does not stop the main save; a failing main write reports false', () => {
  const st = mem(), s = withChild(st); S.save(st, s); s.prefs.sound = false;
  const noPrev = { ...st, setItem(k, v) { if (k === S.PREV_KEY) throw new Error('quota'); st.d[k] = v; }, getItem: k => st.getItem(k), removeItem: k => st.removeItem(k) };
  assert.equal(S.save(noPrev, s), true); assert.equal(JSON.parse(st.d[S.KEY]).prefs.sound, false);
  assert.equal(S.save({ getItem: () => null, setItem() { throw new Error('full'); } }, s), false);
});
test('unreadable storage does not crash loading', () => { const s = S.load({ getItem() { throw new Error('denied'); }, setItem() {}, removeItem() {} }); assert.deepEqual(s.profiles, []); });
test('privacy: deleting a child and erasing everything leave no copy of their data in backups', () => {
  const st = mem(), s = withChild(st, 'Secretname'); S.save(st, s); S.createProfile(s, { name: 'Other', age: '3-4', language: 'en' }, { id: 'o' }); S.save(st, s);
  assert.match(st.d[S.PREV_KEY], /Secretname/);
  S.deleteProfile(s, 'Secretname'); S.save(st, s); S.forgetBackup(st);
  assert.ok(!Object.values(st.d).some(v => /Secretname/.test(v)), 'no trace after delete');
  st.d[S.CORRUPT_KEY] = 'x'; S.eraseEverything(st); assert.deepEqual(Object.keys(st.d), []);
});

import * as C from '../src/controls/controls.js';
const pinned = async () => { const s = S.load(mem()); await C.setPin(s, '2468'); return s; };
test('PIN recovery: the wait must pass before the PIN can be removed', async () => {
  const s = await pinned(), t0 = 1_000_000;
  assert.equal(C.recoveryState(s, t0), 'none'); assert.equal(C.finishRecovery(s, t0), false);
  assert.equal(C.startRecovery(s, t0), 'waiting'); assert.equal(C.finishRecovery(s, t0 + 9 * 60_000), false); assert.ok(C.hasPin(s));
  assert.equal(C.startRecovery(s, t0 + 5 * 60_000), 'waiting', 'asking again does not restart the wait'); assert.equal(s.lock.recoverAt, t0 + C.RECOVERY_MS);
  assert.equal(C.recoveryState(s, t0 + C.RECOVERY_MS), 'ready'); assert.equal(C.finishRecovery(s, t0 + C.RECOVERY_MS), true); assert.equal(s.lock, null);
});
test('PIN recovery: moving the clock backwards cannot shorten the wait; entering the right PIN cancels it', async () => {
  const s = await pinned(); C.startRecovery(s, 10_000_000); s.lock.recoverAt = 1;            // pretend an edited value far in the past
  assert.equal(C.recoveryState(s, 10_000_000), 'none', 'a started reset that nobody finished expires, so it cannot stay armed for ever');
  assert.equal(C.startRecovery(s, 10_000_000), 'waiting', 'and starting again begins a fresh wait');
  const u = await pinned(); C.startRecovery(u, 10_000_000); assert.equal(C.recoveryState(u, 10_000_000 + C.RECOVERY_MS + 60_000), 'ready');
  assert.equal(C.recoveryState(u, 10_000_000 + C.RECOVERY_MS + C.RECOVERY_WINDOW_MS + 1), 'none');
  C.cancelRecovery(u); assert.equal(C.recoveryState(u, 10_000_000 + C.RECOVERY_MS + 60_000), 'none', 'Back on the wait screen cancels it');
  const t = await pinned(); C.startRecovery(t, 10_000_000); t.lock.recoverAt = 10_000_000 + 999 * 60_000; // far in the future
  assert.equal(C.recoveryState(t, 10_000_000), 'waiting'); assert.equal(C.startRecovery(t, 10_000_000), 'waiting'); assert.equal(t.lock.recoverAt, 10_000_000 + C.RECOVERY_MS);
  assert.equal(await C.checkPin(t, '2468', 11_000_000), 'ok'); assert.equal(t.lock.recoverAt, undefined);
  assert.equal(C.startRecovery({ lock: null }), 'none');
  assert.equal(C.RECOVERY_MS, 600_000, 'the strings promise ten minutes');
});

// ---- found by the independent audit (4 Dec) ----
import { KEY as K2, load as load2, save as save2, takeConflict, cleanName as cn, createProfile as cp2 } from '../src/progress/store.js';
const mem2 = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
test('two tabs: a stale tab cannot overwrite what another tab saved', () => {
  const st = mem2(), a = load2(st), b = load2(st);
  cp2(a, { name: 'Sam', age: '5-6', language: 'en' }); assert.equal(save2(st, a), true);
  assert.equal(save2(st, b), false, 'tab B still holds the old copy and is refused'); assert.equal(takeConflict(), true);
  assert.equal(load2(st).profiles.length, 1, 'Sam is still saved');
  const b2 = load2(st); cp2(b2, { name: 'Mia', age: '5-6', language: 'en' }); assert.equal(save2(st, b2), true, 'after reloading, tab B saves normally');
  assert.equal(load2(st).profiles.length, 2);
});
test('names: invisible and direction-changing characters are refused, look-alikes are duplicates', () => {
  for (const bad of ['Mia‮evil', 'Mia​', 'Mi⁦a']) assert.equal(cn(bad).ok, false, JSON.stringify(bad));
  assert.equal(cn('తెలుగు').ok, true); assert.equal(cn('मिया').ok, true); assert.equal(cn('ليلى').ok, true);
  const s = load2(mem2()); cp2(s, { name: 'Zoé', age: '5-6', language: 'en' }); // e + combining acute
  assert.equal(cp2(s, { name: 'Zoé', age: '5-6', language: 'en' }).code, 'err.dupe');
});

test('PIN pause doubles with each round of five wrong tries, is capped at an hour, and a correct PIN resets it', async () => {
  const s = await pinned(); let now = 20_000_000; const round = async () => { let r; for (let i = 0; i < C.MAX_FAILS; i++) r = await C.checkPin(s, '0000', now); return r; };
  assert.equal(await round(), 'locked'); assert.equal(s.lock.until - now, 30_000);
  now = s.lock.until + 1; assert.equal(await round(), 'locked'); assert.equal(s.lock.until - now, 60_000);
  now = s.lock.until + 1; await round(); assert.equal(s.lock.until - now, 120_000);
  for (let k = 0; k < 12; k++) { now = s.lock.until + 1; await round(); } assert.equal(s.lock.until - now, C.MAX_LOCK_MS);
  now = s.lock.until + 1; assert.equal(await C.checkPin(s, '2468', now), 'ok'); assert.equal(s.lock.strikes, 0);
  assert.equal(await round(), 'locked'); assert.equal(s.lock.until - now, 30_000, 'back to the first pause');
});
