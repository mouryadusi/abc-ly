import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { positionalForms, NO_FORWARD_JOIN } from '../src/i18n/forms.js';
const ar = JSON.parse(fs.readFileSync(new URL('../content/ar.json', import.meta.url), 'utf8')).groups.flatMap(g => g.characters);
test('joining letters get four forms using zero-width joiners; the font does the shaping', () => {
  assert.deepEqual(positionalForms('ب'), { isolated: 'ب', initial: 'ب‍', medial: '‍ب‍', final: '‍ب', forward: true });
});
test('letters that do not join forward have only alone and end forms', () => {
  for (const c of 'ادذرزو') { const f = positionalForms(c); assert.equal(f.initial, null, c); assert.equal(f.medial, null, c); assert.ok(f.final, c); assert.equal(f.forward, false); }
});
test('non-Arabic text and multi-character input give nothing', () => {
  for (const x of ['A', 'అ', 'क', '', 'بب', ' ']) assert.equal(positionalForms(x), null, JSON.stringify(x));
});
test('every Arabic lesson letter has forms; the non-joining ones in the lesson are exactly ا د ذ ر ز و', () => {
  assert.equal(ar.length, 28); for (const c of ar) assert.ok(positionalForms(c), c);
  assert.deepEqual(ar.filter(c => !positionalForms(c).forward).sort(), [...'ادذرزو'].sort());
  assert.ok(NO_FORWARD_JOIN.has('ة'));
});
