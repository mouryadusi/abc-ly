import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { educatorPackage, nativePackage, writeAll, TAGS } from '../scripts/review-packages.mjs'; import { STRINGS } from '../src/i18n/strings.js';
test('educator packages list every character, carry a content fingerprint and no approval', () => {
  for (const tag of TAGS) {
    const lang = JSON.parse(fs.readFileSync(`content/${tag}.json`, 'utf8')), p = educatorPackage(tag), n = lang.groups.reduce((a, g) => a + g.characters.length, 0);
    assert.equal(p.total, n, tag); assert.match(p.contentHash, /^[0-9a-f]{64}$/); assert.match(p.md, /DRAFT\. Not reviewed/); assert.match(p.md, /Reviewer full name: _+/);
    assert.equal(p.csv.trim().split('\r\n').length, n + 1);
    assert.doesNotMatch(p.md, /approved by|Decision \(approve[^\n]*: [A-Za-z]/);
  }
});
test('native-speaker packages cover every string, keep the AI-draft label and leave the reviewer columns empty', () => {
  for (const tag of ['te', 'hi', 'ar']) {
    const p = nativePackage(tag); assert.ok(p.rows >= Object.keys(STRINGS.en).length, tag); assert.match(p.md, /written by an AI model and has not been read by a native speaker/);
    for (const line of p.csv.trim().split('\r\n').slice(1, 30)) assert.match(line, /,,,$|,,$/); // last three columns blank
  }
  assert.match(nativePackage('ar').md, /Right-to-left/); assert.doesNotMatch(nativePackage('te').md, /Right-to-left/);
});
test('packages are deterministic', () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-')), b = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-')); writeAll(a); writeAll(b);
  for (const f of fs.readdirSync(a)) assert.equal(fs.readFileSync(path.join(a, f), 'utf8'), fs.readFileSync(path.join(b, f), 'utf8'), f);
  for (const d of [a, b]) fs.rmSync(d, { recursive: true });
});
