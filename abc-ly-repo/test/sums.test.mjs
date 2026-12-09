import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSum, answerSum, verifySum } from '../src/learning/sums.js';
const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
test('5000 generated sums per age band verify; 3-4 never subtract; no answer is negative or above the band maximum', () => {
  for (const age of ['3-4', '5-6', '7-8']) { const rng = seeded(21); for (let i = 0; i < 5000; i++) { const q = makeSum(age, { rng }); assert.deepEqual(verifySum(q, age), [], `${age} ${q.key}`); if (age === '3-4') assert.equal(q.op, '+'); } }
});
test('both operations appear for 5-6 and 7-8 and avoid steers away from recent sums', () => {
  const rng = seeded(5), ops = new Set(); for (let i = 0; i < 300; i++) ops.add(makeSum('5-6', { rng }).op); assert.equal(ops.size, 2);
  const first = makeSum('3-4', { rng: seeded(1) }); const again = makeSum('3-4', { rng: seeded(1), avoid: [first.key] }); assert.notEqual(again.key, first.key);
});
test('a wrong option is a miss that does not finish; the right one finishes once', () => {
  const q = makeSum('5-6', { rng: seeded(8) });
  assert.equal(answerSum(q, q.opts.find(o => o !== q.ans)), 'miss'); assert.equal(q.done, 0);
  assert.equal(answerSum(q, q.ans), 'done'); assert.equal(answerSum(q, q.ans), 'ignored');
});
test('fault injection: the checker rejects wrong answers, negatives, duplicates and subtraction for 3-4', () => {
  const q = makeSum('5-6', { rng: seeded(3) });
  assert.ok(verifySum({ ...q, ans: q.ans + 1 }, '5-6').length);
  assert.ok(verifySum({ ...q, op: '-', a: 2, b: 5, ans: -3 }, '5-6').length);
  assert.ok(verifySum({ ...q, opts: [q.ans, q.ans, 1, 2] }, '5-6').length);
  assert.ok(verifySum({ a: 3, b: 1, op: '-', ans: 2, opts: [2, 1, 3, 4] }, '3-4').length);
});
