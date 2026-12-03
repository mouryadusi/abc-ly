import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/progress/store.js';
import { stars, nextStage, nextLetter, todayPlan, nextActivity, planFor } from '../src/learning/journey.js';
import { STICKERS, totalStars, unlocked, nextSticker } from '../src/learning/rewards.js';
import { makePop, popBubble, makeOrder, placeTile, popSize, orderSize } from '../src/learning/games.js';
import { readDay, logPractice, logGame, addSeconds, week, weekTotals, KEEP_DAYS } from '../src/progress/activity.js';
import { localDay } from '../src/learning/srs.js';

const mem = () => ({ d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } });
const seeded = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const mk = (age = '5-6') => { const s = S.load(mem()); S.createProfile(s, { name: 'Mira', age, language: 'en' }, { id: 'p1' }); return s; };
const CH = ['A', 'B', 'C', 'D'];

test('stars follow the writing stages: trace 1, guided 2, mastery 3; games and looking earn nothing', () => {
  assert.equal(stars(undefined), 0);
  assert.equal(stars({ seen: 1, rg: 9 }), 0);
  assert.equal(stars({ tp: 1 }), 1);
  assert.equal(stars({ tp: 1, gp: 1, i: 1 }), 2);
  assert.equal(stars({ tp: 1, gp: 1, i: 2 }), 3);
});
test('age plans differ in pace and stages, never in what mastery means', () => {
  assert.deepEqual(['3-4', '5-6', '7-8'].map(a => planFor(a).newPerDay), [1, 2, 3]);
  const traced = { seen: 1, tp: 1 };
  assert.equal(nextStage(traced, '3-4'), null);
  assert.equal(nextStage(traced, '5-6'), 2);
  assert.equal(nextStage({ seen: 1, tp: 1, gp: 1 }, '7-8'), 3);
  assert.equal(nextStage(undefined, '7-8'), 0);
  assert.equal(S.isMastered(traced), false);
});
test('next letter finishes a started letter first, then follows language order, then unmastered, then none', () => {
  assert.equal(nextLetter(CH, {}, '5-6'), 'A');
  assert.equal(nextLetter(CH, { C: { seen: 1 } }, '5-6'), 'C');
  assert.equal(nextLetter(CH, { A: { seen: 1, tp: 1, gp: 1 } }, '5-6'), 'B');
  const done = Object.fromEntries(CH.map(c => [c, { seen: 1, tp: 1 }]));
  assert.equal(nextLetter(CH, done, '3-4'), 'A', 'complete for age but not mastered');
  const all = Object.fromEntries(CH.map(c => [c, { seen: 1, tp: 1, gp: 1, i: 2 }]));
  assert.equal(nextLetter(CH, all, '3-4'), null);
});
test('today plan: review appears only when needed, and each step completes from real activity', () => {
  const s = mk(), day = 100, args = () => ({ chars: CH, progress: s.progress.p1.en, age: '5-6', today: day, log: readDay(s, 'p1', day) });
  let plan = todayPlan(args());
  assert.deepEqual(plan.map(x => x.id), ['learn', 'play']);
  assert.deepEqual(nextActivity(args()), { type: 'learn', target: 'A', stage: 0 });
  S.recordAttempt(s, 'p1', 'en', 'A', 1, false, day);
  plan = todayPlan(args());
  assert.deepEqual([plan[0].id, plan[0].done, plan[0].count], ['review', false, 1]);
  assert.equal(nextActivity(args()).type, 'review');
  S.recordMemory(s, 'p1', 'en', 'A', true, day);
  assert.deepEqual([todayPlan(args())[0].id, todayPlan(args())[0].done], ['review', true]);
  S.recordAttempt(s, 'p1', 'en', 'B', 1, true, day);
  assert.equal(todayPlan(args()).find(x => x.id === 'learn').done, true, 'two letters practised');
  logGame(s, 'p1', day);
  assert.equal(nextActivity(args()).type, 'done');
});
test('stickers unlock in order from total stars across languages', () => {
  assert.equal(totalStars({ en: { A: { tp: 1, gp: 1, i: 2 } }, te: { 'అ': { tp: 1 } } }), 4);
  assert.deepEqual(unlocked(0), []);
  assert.deepEqual(unlocked(3), ['sun', 'balloon']);
  assert.deepEqual(nextSticker(3), { id: 'fish', need: 6, left: 3 });
  assert.equal(nextSticker(999), null);
  assert.deepEqual(STICKERS.map(x => x.need), [...STICKERS.map(x => x.need)].sort((a, b) => a - b));
});
test('activity log: counts practice, keeps unique passed letters, drops days older than the window', () => {
  const s = mk();
  logPractice(s, 'p1', 10, { letter: 'en:A', passed: true });
  logPractice(s, 'p1', 10, { letter: 'en:A', passed: true, review: true });
  logPractice(s, 'p1', 10, { letter: 'en:B', passed: false });
  addSeconds(s, 'p1', 10, 90);
  assert.deepEqual(readDay(s, 'p1', 10), { sec: 90, tries: 3, passes: 2, reviews: 1, games: 0, extra: 0, letters: ['en:A'] });
  const w = week(s, 'p1', 12);
  assert.equal(w.length, 7);
  assert.equal(w[4].day, 10);
  assert.deepEqual(weekTotals(w), { minutes: 2, activeDays: 1, letters: 1, tries: 3, passes: 2, games: 0 });
  logGame(s, 'p1', 10 + KEEP_DAYS);
  assert.equal(s.activity.p1[10], undefined);
});
test('deleting a child removes activity; export carries it', () => {
  const s = mk();
  S.recordAttempt(s, 'p1', 'en', 'A', 1, true, 5);
  assert.ok(S.exportProfile(s, 'p1', 0).activity[5]);
  S.deleteProfile(s, 'p1');
  assert.equal(s.activity.p1, undefined);
});
test('older saves gain new preference defaults without losing their own', () => {
  const st = mem();
  st.setItem(S.KEY, JSON.stringify({ v: 2, active: null, profiles: [], progress: {}, prefs: { theme: 'dark', slow: true } }));
  const s = S.load(st);
  assert.deepEqual([s.prefs.theme, s.prefs.slow, s.prefs.sound, s.prefs.words], ['dark', true, true, true]);
  assert.deepEqual(s.activity, {});
});
test('editing a child validates the name and rejects duplicates', () => {
  const s = mk();
  S.createProfile(s, { name: 'Ravi', age: '5-6', language: 'en' }, { id: 'p2' });
  assert.equal(S.updateProfile(s, 'p2', { name: 'mira', age: '5-6' }).code, 'err.dupe');
  assert.equal(S.updateProfile(s, 'p2', { name: ' ', age: '5-6' }).code, 'err.name.empty');
  assert.ok(S.updateProfile(s, 'p2', { name: 'Ravi K', age: '7-8', buddy: 'leaf' }).ok);
  assert.deepEqual([s.profiles[1].name, s.profiles[1].age, s.profiles[1].buddy], ['Ravi K', '7-8', 'leaf']);
});
test('local day follows the device clock offset', () => {
  const at = offset => ({ getTime: () => 86_400_000 * 10 + 23 * 3_600_000, getTimezoneOffset: () => offset });
  assert.equal(localDay(at(0)), 10);
  assert.equal(localDay(at(-240)), 11, 'UTC+4 is already tomorrow');
  assert.equal(localDay(at(300)), 10);
});
test('bubble pop: right number of targets, no impostors, finishes only when all targets are popped', () => {
  for (const age of ['3-4', '5-6', '7-8']) {
    const q = makePop([['a', 'b', 'c', 'd', 'e']], age, seeded(3)), { bubbles, targets } = popSize(age);
    assert.equal(q.items.length, bubbles);
    assert.equal(q.items.filter(c => c === q.ans).length, targets);
    const wrong = q.items.findIndex(c => c !== q.ans);
    assert.equal(popBubble(q, wrong), 'miss');
    const idx = q.items.flatMap((c, i) => (c === q.ans ? [i] : []));
    idx.slice(0, -1).forEach(i => assert.equal(popBubble(q, i), 'hit'));
    assert.equal(popBubble(q, idx[0]), 'ignored');
    assert.equal(popBubble(q, idx.at(-1)), 'done');
  }
  assert.equal(makePop([['a']], '5-6'), null);
});
test('letter order: consecutive run, never pre-solved, accepts only the next letter', () => {
  const group = 'abcdefghij'.split('');
  for (let seed = 1; seed < 60; seed++) {
    const q = makeOrder([group], '7-8', seeded(seed));
    assert.equal(q.run.length, orderSize('7-8'));
    assert.equal(group.join('').includes(q.run.join('')), true);
    assert.notDeepEqual(q.tiles, q.run);
    assert.equal(placeTile(q, q.run[1]), 'miss');
    q.run.slice(0, -1).forEach(c => assert.equal(placeTile(q, c), 'hit'));
    assert.equal(placeTile(q, q.run[0]), 'ignored');
    assert.equal(placeTile(q, q.run.at(-1)), 'done');
  }
});
