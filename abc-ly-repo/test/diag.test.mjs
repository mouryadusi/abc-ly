import test from 'node:test'; import assert from 'node:assert/strict';
import { record, read, clear, redact, asText, MAX_ENTRIES } from '../src/progress/diag.js'; import { DIAG_KEY, eraseEverything } from '../src/progress/store.js';
const mem = () => ({ d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } });
test('children\'s names, emails and URL hosts/queries are removed before anything is stored', () => {
  const st = mem(); record(st, new Error('Cannot read Mira at https://example.com/web/js/app.js?token=abc and mail mira@x.org'), { names: ['Mira'], where: 'route:Mira' });
  const e = read(st)[0], all = JSON.stringify(e);
  assert.ok(!/Mira|mira@|example\.com|token=abc/.test(all), all); assert.match(e.msg, /\[name\]/); assert.match(e.msg, /\/web\/js\/app\.js/);
});
test('the log is capped, repeats collapse into one counted entry, text is length-limited', () => {
  const st = mem(); for (let i = 0; i < 40; i++) record(st, new Error('e' + i));
  assert.equal(read(st).length, MAX_ENTRIES); for (let i = 0; i < 5; i++) record(st, new Error('loop'));
  assert.equal(read(st).at(-1).n, 5); assert.equal(read(st).length, MAX_ENTRIES); assert.ok(redact('x'.repeat(5000)).length <= 300);
  assert.match(asText(read(st)), /loop.*\(x5\)/);
});
test('non-Error values, corrupt stored data and failing storage never throw', () => {
  const st = mem(); assert.ok(record(st, 'plain string')); assert.ok(record(st, { message: 'obj' })); assert.ok(record(st, undefined));
  st.d[DIAG_KEY] = '{{{'; assert.deepEqual(read(st), []); st.d[DIAG_KEY] = '{"a":1}'; assert.deepEqual(read(st), []);
  assert.equal(record({ getItem: () => null, setItem() { throw new Error('full'); } }, new Error('x')), false);
});
test('clear and erase-everything remove the log', () => { const st = mem(); record(st, new Error('x')); clear(st); assert.equal(st.d[DIAG_KEY], undefined); record(st, new Error('y')); eraseEverything(st); assert.equal(st.d[DIAG_KEY], undefined); });

import { redact as redact2 } from '../src/progress/diag.js';
test('redaction ignores letter case', () => { assert.equal(redact2('Error for ANNA and anna and Anna', ['Anna']).includes('anna'), false); assert.equal(redact2('x ANNA y', ['Anna']), 'x [name] y'); });
