// Memory pairs. Pair count grows with the child's age group.
export const pairsForAge = a => ({ '3-4': 3, '5-6': 4, '7-8': 6 }[a] ?? 4);
export function buildDeck(chars, pairs, rng = Math.random) {
  const shuf = a => a.map(x => [rng(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const pick = shuf(chars).slice(0, Math.min(pairs, chars.length));
  return shuf(pick.flatMap(c => [{ ch: c }, { ch: c }]));
}
export const createGame = deck => ({ deck, open: [], matched: new Set(), moves: 0 });
export function pick(g, idx) {
  const c = g.deck[idx];
  if (!c || g.matched.has(c.ch) || g.open.includes(idx) || g.open.length >= 2) return { event: 'ignored' };
  g.open.push(idx);
  if (g.open.length === 1) return { event: 'first' };
  g.moves++;
  const [a, b] = g.open;
  if (g.deck[a].ch === g.deck[b].ch) { g.matched.add(c.ch); g.open = []; return { event: 'match', done: g.matched.size * 2 === g.deck.length }; }
  return { event: 'miss' };
}
export const resolveMiss = g => { g.open = []; };
