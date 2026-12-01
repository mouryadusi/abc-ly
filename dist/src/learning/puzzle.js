// Missing-letter puzzle: five consecutive letters from one group, one hidden, four options.
// Recognition practice only; it never counts towards mastery. `groups` is an array of character arrays.
// `rng` is injectable so tests are deterministic.
export function makePuzzle(groups, rng = Math.random) {
  const shuf = a => a.map(x => [rng(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const usable = groups.filter(g => g.length >= 8);
  if (!usable.length) return null;
  const g = shuf(usable)[0], s = Math.floor(rng() * (g.length - 4)), run = g.slice(s, s + 5);
  const hole = 1 + Math.floor(rng() * 3), ans = run[hole];
  const distractors = shuf(g.filter(c => !run.includes(c))).slice(0, 3);
  return { run, hole, ans, opts: shuf([ans, ...distractors]), done: 0, miss: 0 };
}

// Four-option question for "listen and find": one target, three other letters from the same group.
export function makeChoice(groups, rng = Math.random) {
  const shuf = a => a.map(x => [rng(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const usable = groups.filter(g => g.length >= 4);
  if (!usable.length) return null;
  const g = shuf(usable)[0], ans = g[Math.floor(rng() * g.length)];
  return { ans, opts: shuf([ans, ...shuf(g.filter(c => c !== ans)).slice(0, 3)]), done: 0, miss: 0 };
}
