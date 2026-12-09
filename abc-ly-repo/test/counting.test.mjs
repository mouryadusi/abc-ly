import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCount, answerCount, verifyCount, countMax } from '../src/learning/counting.js';
const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
test('5000 generated questions per age band verify and stay in range', () => {
  for (const age of ['3-4', '5-6', '7-8']) { const rng = seeded(9); for (let i = 0; i < 5000; i++) assert.deepEqual(verifyCount(makeCount(age, { rng }), age), [], age); }
  assert.equal(countMax('3-4'), 5); assert.equal(countMax('7-8'), 20); assert.equal(countMax('?'), 10);
});
test('every number in range is reachable and avoid skips recent numbers', () => {
  const seen = new Set(), rng = seeded(4); for (let i = 0; i < 2000; i++) seen.add(makeCount('5-6', { rng }).ans);
  assert.equal(seen.size, 10);
  for (let i = 0; i < 200; i++) assert.ok(![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(makeCount('5-6', { rng, avoid: [1, 2, 3, 4, 5, 6, 7, 8, 9] }).ans));
});
test('a wrong answer is a miss that does not finish; the right one finishes once', () => {
  const q = makeCount('5-6', { rng: seeded(2) }), wrong = q.opts.find(o => o !== q.ans);
  assert.equal(answerCount(q, wrong), 'miss'); assert.equal(q.done, 0); assert.equal(q.miss, 1);
  assert.equal(answerCount(q, q.ans), 'done'); assert.equal(answerCount(q, q.ans), 'ignored');
});
test('fault injection: the checker rejects a wrong count, a missing answer and duplicate options', () => {
  const q = makeCount('5-6', { rng: seeded(6) });
  assert.ok(verifyCount({ ...q, ans: q.ans + 1 }, '5-6').length);
  assert.ok(verifyCount({ ...q, opts: q.opts.map(o => (o === q.ans ? q.ans === 1 ? 2 : 1 : o)).map((o, i) => (i ? o : q.opts[1])) }, '5-6').length);
  assert.ok(verifyCount({ ...q, items: [...q.items, 1] }, '5-6').length);
});
