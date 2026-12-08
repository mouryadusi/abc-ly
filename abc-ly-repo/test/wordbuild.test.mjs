// Word building: questions come from makeBuild and are re-checked by verifyBuild (written from the rules). Fault injection proves the checker can fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildWords, makeBuild, placeBuild, undoBuild, builtText, verifyBuild } from '../src/learning/wordbuild.js';
const CODES = ['en', 'hi', 'te', 'ar'];
const L = Object.fromEntries(CODES.map(c => [c, JSON.parse(fs.readFileSync(`content/${c}.json`, 'utf8'))]));
const W = Object.fromEntries(CODES.map(c => [c, JSON.parse(fs.readFileSync(`content/words/${c}.json`, 'utf8'))]));
const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

test('every language has usable words, and 2000 generated questions per language verify', () => {
  for (const c of CODES) {
    assert.ok(buildWords(L[c], W[c]).length >= 5, `${c} has too few buildable words`);
    const rng = seeded(7);
    for (let i = 0; i < 2000; i++) { const q = makeBuild(L[c], W[c], { rng }); assert.deepEqual(verifyBuild(q, L[c], W[c]), [], `${c} ${q.word}`); }
  }
});
test('spelling the word in order finishes it and rebuilds the exact word (including Telugu syllables and Arabic joining)', () => {
  for (const c of CODES) {
    const q = makeBuild(L[c], W[c], { rng: seeded(3) });
    let r; for (const ch of q.parts) { const t = q.tiles.find(t => t.c === ch && !q.placed.includes(t.id)); r = placeBuild(q, t.id); }
    assert.equal(r, 'done'); assert.equal(q.done, 1); assert.equal(builtText(q), q.word);
    assert.equal(placeBuild(q, q.tiles[0].id), 'ignored');
  }
});
test('a wrong tile is a miss that changes nothing; an already placed tile and an unknown id are ignored; undo takes back one letter', () => {
  const q = makeBuild(L.en, W.en, { rng: seeded(11) });
  const wrong = q.tiles.find(t => t.c !== q.parts[0]);
  if (wrong) { assert.equal(placeBuild(q, wrong.id), 'miss'); assert.equal(q.placed.length, 0); assert.equal(q.miss, 1); }
  const first = q.tiles.find(t => t.c === q.parts[0]); assert.equal(placeBuild(q, first.id), q.parts.length === 1 ? 'done' : 'ok');
  assert.equal(placeBuild(q, first.id), 'ignored'); assert.equal(placeBuild(q, 999), 'ignored');
  assert.equal(undoBuild(q), true); assert.equal(q.placed.length, 0); assert.equal(undoBuild(q), false);
});
test('tiles are never handed over already in order when another order exists, and avoid skips words already seen', () => {
  for (const c of CODES) { const rng = seeded(5); for (let i = 0; i < 300; i++) { const q = makeBuild(L[c], W[c], { rng }); if (new Set(q.parts).size > 1) assert.notEqual(q.tiles.map(t => t.c).join(''), q.word, `${c} ${q.word}`); } }
  const all = buildWords(L.en, W.en).map(w => w.word), q = makeBuild(L.en, W.en, { avoid: all.slice(1), rng: seeded(1) });
  assert.equal(q.word, all[0]);
});
test('fault injection: the checker rejects a bad tile set, a wrong picture and a word that is not listed', () => {
  const q = makeBuild(L.en, W.en, { rng: seeded(2) });
  assert.ok(verifyBuild({ ...q, tiles: q.tiles.slice(1) }, L.en, W.en).length);
  assert.ok(verifyBuild({ ...q, tiles: q.tiles.map((t, i) => (i ? t : { ...t, c: 'Z' })) }, L.en, W.en).length);
  assert.ok(verifyBuild({ ...q, pic: 'x' }, L.en, W.en).length);
  assert.ok(verifyBuild({ ...q, word: 'qqqq' }, L.en, W.en).length);
  assert.equal(makeBuild(L.en, { words: {} }), null);
});
