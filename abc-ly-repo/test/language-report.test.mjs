import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { outputs, collect } from '../scripts/language-coverage.mjs';
const ROOT = path.resolve(import.meta.dirname, '..');
test('the coverage dashboard and language docs are current (run `npm run languages:report`)', () => {
  for (const [f, text] of Object.entries(outputs())) assert.equal(fs.readFileSync(path.join(ROOT, f), 'utf8'), text, f);
});
test('the report never shows a language as fully supported or any approved handwriting that does not exist', () => {
  const rows = collect();
  assert.equal(rows.length, 107); assert.ok(rows.every(r => r.fullySupported === false));
  assert.deepEqual(rows.filter(r => r.tier !== 'planned').map(r => [r.tag, r.strokesApproved]).sort(), [['ar', 0], ['en', 0], ['hi', 0], ['te', 0]]);
  assert.equal(rows.find(r => r.tag === 'te').characters, 52); assert.equal(rows.find(r => r.tag === 'ar').characters, 28);
  assert.ok(rows.filter(r => r.tier === 'planned').every(r => r.strings.startsWith('0/') && r.words === 'none' && r.font === 'none bundled'));
  const html = fs.readFileSync(path.join(ROOT, 'web/coverage.html'), 'utf8');
  assert.ok(!/<script/i.test(html), 'the dashboard runs no script'); assert.match(html, /0 are fully supported/);
});
