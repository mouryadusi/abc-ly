// "Add and take away": small sums with pictures. Ranges by age band; no negative answers. The answer is computed from the two
// numbers shown and re-checked independently by verifySum. Digits 0-9 are used in every language.
export const SUM_RULES = { '3-4': { max: 5, sub: false }, '5-6': { max: 10, sub: true }, '7-8': { max: 20, sub: true } };
export const sumRule = age => SUM_RULES[age] ?? SUM_RULES['5-6'];
export function makeSum(age, { rng = Math.random, avoid = [] } = {}) {
  const { max, sub } = sumRule(age), r = n => Math.floor(rng() * n);
  for (let tries = 0; ; tries++) {
    const op = sub && r(2) ? '-' : '+';
    let a, b;
    if (op === '+') { a = 1 + r(max - 1); b = 1 + r(max - a); } else { a = 2 + r(max - 1); b = 1 + r(a - 1); }
    const key = `${a}${op}${b}`;
    if (avoid.includes(key) && tries < 30) continue;
    const ans = op === '+' ? a + b : a - b, cand = [ans - 2, ans - 1, ans + 1, ans + 2].filter(x => x >= 0 && x <= max), wrong = [];
    while (wrong.length < 3) { const c = (wrong.length < cand.length && rng() < 0.8) ? cand[wrong.length] : r(max + 1); if (c !== ans && !wrong.includes(c)) wrong.push(c); }
    const opts = [ans, ...wrong].map(x => [rng(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    return { kind: 'sum', a, b, op, key, ans, opts, max, done: 0, miss: 0 };
  }
}
export function answerSum(q, n) { if (q.done) return 'ignored'; if (n === q.ans) { q.done = 1; return 'done'; } q.miss = 1; return 'miss'; }
export function verifySum(q, age) {
  const e = [], { max, sub } = sumRule(age);
  if (q.op === '-' && !sub) e.push('subtraction not used at this age');
  if (!Number.isInteger(q.a) || !Number.isInteger(q.b) || q.a < 1 || q.b < 1) e.push('operands must be whole numbers from 1');
  const ans = q.op === '+' ? q.a + q.b : q.a - q.b;
  if (q.ans !== ans) e.push('wrong answer');
  if (ans < 0 || ans > max || q.a > max) e.push('outside the age range');
  if (q.opts.length !== 4 || new Set(q.opts).size !== 4 || !q.opts.includes(q.ans)) e.push('options must be 4 different numbers including the answer');
  if (q.opts.some(o => !Number.isInteger(o) || o < 0 || o > max)) e.push('option out of range');
  return e;
}
