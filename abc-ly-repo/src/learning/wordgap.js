// "Missing letter" built from the language's own word list. Every question is: a word from the verified list, its picture,
// and the letter the word begins with taken out. The answer is not computed, it is the letter the word list says the word begins with,
// and the question can be re-checked from the word list alone by `verifyGap`.
import { graphemes, joinedRemainder } from '../text/graphemes.js';

// Words usable for this game: the first visible letter (grapheme) of the word IS the listed letter, and the word is in the alphabet.
export function gapWords(lang, wordsFile) {
  const alphabet = new Set(lang.groups.flatMap(g => g.characters));
  const out = [];
  for (const [letter, w] of Object.entries(wordsFile?.words ?? {})) {
    const g = graphemes(w.word, lang.code);
    if (g.length >= 2 && g[0] === letter && alphabet.has(letter)) out.push({ letter, word: w.word.normalize('NFC'), pic: w.pic ?? '' });
  }
  return out;
}
// The group that holds the letter supplies the wrong answers: same kind of letter, so a vowel is never offered against consonants.
const groupOf = (lang, letter) => lang.groups.find(g => g.characters.includes(letter))?.characters ?? [];
// A wrong answer must not make another word from the list (then there would be two right answers).
function spoils(words, g, letter, other) { return words.some(w => w.word === other + g.slice(1).join('')); }

export function makeGap(lang, wordsFile, { rng = Math.random, known = null, avoid = [] } = {}) {
  const words = gapWords(lang, wordsFile);
  const pool = words.filter(w => (!known || known.includes(w.letter)) && !avoid.includes(w.word));
  const use = pool.length ? pool : words.filter(w => !avoid.includes(w.word));
  if (!use.length) return null;
  const pick = a => a[Math.floor(rng() * a.length)];
  const target = pick(use), g = graphemes(target.word, lang.code);
  const sameGroup = groupOf(lang, target.letter).filter(c => c !== target.letter && !spoils(words, g, target.letter, c));
  const pref = known ? sameGroup.filter(c => known.includes(c)) : sameGroup;
  const src = pref.length >= 3 ? pref : sameGroup;
  if (src.length < 3) return null;
  const bag = [...src], wrong = [];
  while (wrong.length < 3) wrong.push(bag.splice(Math.floor(rng() * bag.length), 1)[0]);
  const opts = [target.letter, ...wrong].map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return { kind: 'word', lang: lang.code, word: target.word, pic: target.pic, parts: g, hole: 0, ans: target.letter, opts,
    before: '', after: joinedRemainder(target.letter, g.slice(1).join('')), done: 0, miss: 0 };
}

// Independent check, written from the rules, not from makeGap. Returns a list of problems; empty means the question is sound.
export function verifyGap(q, lang, wordsFile) {
  const e = [], words = gapWords(lang, wordsFile), alphabet = new Set(lang.groups.flatMap(g => g.characters));
  const entry = words.find(w => w.word === q.word);
  if (!entry) return ['the word is not in the language\'s word list (or its first letter does not match the list)'];
  const parts = graphemes(q.word, lang.code);
  if (parts.join('') !== q.word) e.push('segmentation does not rebuild the word');
  if (q.ans !== parts[q.hole]) e.push('the answer is not the hidden letter of the word');
  if (q.ans !== entry.letter) e.push('the answer differs from the listed letter');
  if (new Set(q.opts).size !== q.opts.length) e.push('duplicate options');
  if (q.opts.length !== 4 || !q.opts.includes(q.ans)) e.push('options must be 4 and include the answer');
  for (const o of q.opts) {
    if (!alphabet.has(o)) e.push(`option ${o} is not a letter of ${lang.code}`);
    if (o !== q.ans) {
      if (groupOf(lang, o) !== groupOf(lang, q.ans) && !groupOf(lang, o).includes(q.ans)) e.push(`option ${o} is from another letter group`);
      const rebuilt = parts.map((p, i) => (i === q.hole ? o : p)).join('');
      if (words.some(w => w.word === rebuilt)) e.push(`option ${o} also makes a listed word`);
    }
  }
  if (q.pic !== entry.pic) e.push('picture does not belong to the word');
  return e;
}
