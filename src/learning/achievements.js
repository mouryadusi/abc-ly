// Badges are earned from real progress only. No streaks, no timers, no rankings.
import { isMastered } from '../progress/store.js';
export function earned(P, languages) {
  const recs = Object.values(P || {}).flatMap(L => Object.values(L)), out = [];
  const add = (id, title, detail, vars) => out.push({ id, title, detail, key: id.split(':')[0], vars });
  if (recs.some(r => r.seen)) add('first-letter', 'First letter', 'Opened a first letter.');
  if (recs.some(r => r.tp)) add('first-trace', 'First trace', 'Traced a letter.');
  if (recs.some(r => r.gp)) add('first-guided', 'Steady hand', 'Wrote a letter on a faint guide.');
  if (recs.some(r => r.i >= 1)) add('first-memory', 'From memory', 'Wrote a letter from memory.');
  if (recs.some(r => r.rg >= 1)) add('first-find', 'Sharp eyes', 'Found a letter in a game.');
  const m = recs.filter(isMastered).length;
  if (m >= 1) add('first-mastered', 'Mastered one', 'Mastered a first letter.');
  if (m >= 5) add('five-mastered', 'Five mastered', 'Mastered five letters.');
  for (const [code, L] of Object.entries(languages || {})) L.groups.forEach((g, gi) => {
    const lp = (P || {})[code] || {};
    if (g.characters.length >= 2 && g.characters.every(c => lp[c] && lp[c].tp)) add(`traced:${code}:${gi}`, 'All traced', `Traced every letter in ${g.title} (${L.name}).`, { group: g.title, code, gi });
  });
  return out;
}
