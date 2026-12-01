// Two recognition games that need no audio. Like every game they never count towards mastery.
// `groups` is an array of character arrays; `rng` is injectable so tests are deterministic.
const shuffle = (a, rng) => a.map(x => [rng(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

export const popSize = age => ({ '3-4': { bubbles: 6, targets: 2 }, '5-6': { bubbles: 9, targets: 3 }, '7-8': { bubbles: 12, targets: 4 } }[age] ?? { bubbles: 9, targets: 3 });

// Bubble pop: find every copy of one letter among other letters of the same group.
export function makePop(groups, age, rng = Math.random) {
  const usable = groups.filter(g => g.length >= 4);
  if (!usable.length) return null;
  const g = shuffle(usable, rng)[0], ans = g[Math.floor(rng() * g.length)];
  const { bubbles, targets } = popSize(age), others = shuffle(g.filter(c => c !== ans), rng);
  const fill = Array.from({ length: bubbles - targets }, (_, i) => others[i % others.length]);
  return { ans, items: shuffle([...Array(targets).fill(ans), ...fill], rng), popped: new Set(), targets, miss: 0, done: 0 };
}
export function popBubble(q, i) {
  if (q.done || q.popped.has(i) || q.items[i] === undefined) return 'ignored';
  if (q.items[i] !== q.ans) { q.miss++; return 'miss'; }
  q.popped.add(i);
  if (q.popped.size === q.targets) { q.done = 1; return 'done'; }
  return 'hit';
}

export const orderSize = age => ({ '3-4': 3, '5-6': 4, '7-8': 5 }[age] ?? 4);
// Letter order: tap a run of consecutive letters back into the language's own order.
export function makeOrder(groups, age, rng = Math.random) {
  const n = orderSize(age), usable = groups.filter(g => g.length >= n + 1);
  if (!usable.length) return null;
  const g = shuffle(usable, rng)[0], start = Math.floor(rng() * (g.length - n + 1)), run = g.slice(start, start + n);
  let tiles = shuffle(run, rng);
  if (tiles.every((c, i) => c === run[i])) tiles = [...tiles.slice(1), tiles[0]]; // never start already solved
  return { run, tiles, placed: 0, miss: 0, done: 0 };
}
export function placeTile(q, ch) {
  if (q.done) return 'ignored';
  if (q.run.indexOf(ch) < q.placed) return 'ignored';
  if (q.run[q.placed] !== ch) { q.miss++; return 'miss'; }
  q.placed++;
  if (q.placed === q.run.length) { q.done = 1; return 'done'; }
  return 'hit';
}
