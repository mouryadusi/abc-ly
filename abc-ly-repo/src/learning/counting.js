// "Count them": how many pictures are there? Numbers use the digits 0-9 in every language (a local-digit option is not built).
// The answer is the number of pictures drawn, never computed from the options, and the checker below recounts independently.
export const COUNT_MAX = { '3-4': 5, '5-6': 10, '7-8': 20 };
export const countMax = age => COUNT_MAX[age] ?? 10;
export const COUNT_PICS = ['🍎', '⭐', '🐟', '🎈', '🐥', '🌼', '🍪', '🚗'];
export function makeCount(age, { rng = Math.random, avoid = [] } = {}) {
  const max = countMax(age), pick = a => a[Math.floor(rng() * a.length)];
  const pool = Array.from({ length: max }, (_, i) => i + 1).filter(n => !avoid.includes(n)), n = pick(pool.length ? pool : [1, 2, 3]);
  const near = [n - 2, n - 1, n + 1, n + 2].filter(x => x >= 1 && x <= max), wrong = [];
  while (wrong.length < 3) { const c = near.length > wrong.length && rng() < 0.7 ? near.filter(x => !wrong.includes(x))[0] ?? pick(near) : 1 + Math.floor(rng() * max); if (c !== n && !wrong.includes(c)) wrong.push(c); }
  const opts = [n, ...wrong].map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return { kind: 'count', pic: pick(COUNT_PICS), items: Array.from({ length: n }, () => 1), ans: n, opts, max, done: 0, miss: 0 };
}
export function answerCount(q, n) { if (q.done) return 'ignored'; if (n === q.ans) { q.done = 1; return 'done'; } q.miss = 1; return 'miss'; }
export function verifyCount(q, age) {
  const e = [], max = countMax(age);
  if (q.items.length !== q.ans) e.push('answer differs from the number of pictures drawn');
  if (q.ans < 1 || q.ans > max) e.push('answer outside the age range');
  if (q.opts.length !== 4 || new Set(q.opts).size !== 4) e.push('need 4 different options');
  if (!q.opts.includes(q.ans)) e.push('options miss the answer');
  if (q.opts.some(o => !Number.isInteger(o) || o < 1 || o > max)) e.push('option outside the age range');
  return e;
}
