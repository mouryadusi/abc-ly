// "Build the word": the child spells a word from the language's own word list by tapping its letters in order.
// Tiles are the word's visible letters (graphemes), so a Telugu consonant with its vowel sign is one tile and Arabic letters are tiles
// that join when placed. A tile counts when its text equals the next letter of the word, so repeated letters are interchangeable.
import { graphemes } from '../text/graphemes.js';

export const BUILD_MIN = 2, BUILD_MAX = 5;
export function buildWords(lang, wordsFile) {
  const out = [];
  for (const [key, w] of Object.entries(wordsFile?.words ?? {})) {
    const parts = graphemes(w.word, lang.code);
    if (parts.length >= BUILD_MIN && parts.length <= BUILD_MAX && parts.join('') === w.word.normalize('NFC')) out.push({ key, word: w.word.normalize('NFC'), pic: w.pic ?? '', parts });
  }
  return out;
}
export function makeBuild(lang, wordsFile, { rng = Math.random, avoid = [] } = {}) {
  const all = buildWords(lang, wordsFile), pool = all.filter(w => !avoid.includes(w.word)), use = pool.length ? pool : all;
  if (!use.length) return null;
  const t = use[Math.floor(rng() * use.length)];
  let tiles = t.parts.map((c, id) => ({ id, c }));
  const shuffle = a => a.map(x => [rng(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  tiles = shuffle(tiles);
  // never hand over the word already in order when another order exists
  if (tiles.map(x => x.c).join('') === t.word) { // swap two different letters (always possible when the word has more than one distinct letter)
    const i = tiles.findIndex((x, k) => k > 0 && x.c !== tiles[0].c); if (i > 0) [tiles[0], tiles[i]] = [tiles[i], tiles[0]];
  }
  return { kind: 'build', lang: lang.code, ans: t.key, word: t.word, pic: t.pic, parts: t.parts, tiles, placed: [], done: 0, miss: 0, last: '' };
}
// 'ignored' (finished, unknown or already placed) | 'ok' | 'miss' | 'done'. A wrong tile changes nothing but the miss flag.
export function placeBuild(q, id) {
  if (q.done) return 'ignored';
  const t = q.tiles.find(x => x.id === id);
  if (!t || q.placed.includes(id)) return 'ignored';
  if (t.c !== q.parts[q.placed.length]) { q.miss = 1; return 'miss'; }
  q.placed.push(id);
  if (q.placed.length === q.parts.length) { q.done = 1; return 'done'; }
  return 'ok';
}
export function undoBuild(q) { if (q.done || !q.placed.length) return false; q.placed.pop(); return true; }
export const builtText = q => q.placed.map(id => q.tiles.find(x => x.id === id).c).join('');
// Independent check from the rules: the word is in the list, tiles rebuild it exactly, and ids are unique.
export function verifyBuild(q, lang, wordsFile) {
  const e = [], entry = buildWords(lang, wordsFile).find(w => w.word === q.word);
  if (!entry) return ['word is not in the word list (or is outside 2-5 letters)'];
  if (q.pic !== entry.pic) e.push('picture does not belong to the word');
  if (q.tiles.length !== entry.parts.length) e.push('wrong number of tiles');
  if ([...q.tiles.map(t => t.c)].sort().join('|') !== [...entry.parts].sort().join('|')) e.push('tiles are not exactly the word\'s letters');
  if (new Set(q.tiles.map(t => t.id)).size !== q.tiles.length) e.push('duplicate tile ids');
  return e;
}
