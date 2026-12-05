import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { newInventory, validateInventory, approvalErrors, hash, isApprovedInventory } from '../src/content/inventory.js';
import { scaffold, status } from '../scripts/lang-new.mjs';
const ta = () => { const i = newInventory('ta'); i.groups = [{ id: 'vowels', title: 'Vowels', characters: [{ ch: 'அ', kind: 'vowel' }, { ch: 'ஆ', kind: 'vowel' }] }, { id: 'conj', title: 'Conjuncts', characters: [{ ch: 'க்ஷ', kind: 'conjunct', components: ['க', '்', 'ஷ'] }] }]; return i; };
const sign = (i, o = {}) => { i.source = { title: 'Primary Tamil reader', publisher: 'State education board', url: '', year: 2020 }; i.review = { status: 'approved', author: 'Asha K', reviewer: 'Ravi S', date: '2026-12-02', ...o }; i.review.hash = o.hash ?? hash(i); return i; };

test('a new inventory is empty, unapproved, and cannot be approved', () => {
  const i = newInventory('ta'); assert.equal(i.script, 'Taml'); assert.deepEqual(i.groups, []); assert.deepEqual(validateInventory(i), []);
  assert.ok(approvalErrors(i).length); assert.equal(isApprovedInventory(i), false);
  assert.throws(() => newInventory('xx'), /not in the language catalog/);
});
test('a conjunct is one handwriting unit but must list its code points; loose code points are rejected', () => {
  assert.deepEqual(validateInventory(ta()), []);
  const bad = ta(); delete bad.groups[1].characters[0].components; assert.match(validateInventory(bad).join(), /components/);
  const two = ta(); two.groups[0].characters.push({ ch: 'அஆ', kind: 'vowel', components: ['அ', 'ஆ'] }); assert.match(validateInventory(two).join(), /conjunct or syllable/);
});
test('script, normalisation, duplicates and kind are enforced', () => {
  const i = ta(); i.groups[0].characters.push({ ch: 'A', kind: 'vowel' }, { ch: 'அ', kind: 'vowel' }, { ch: 'ஆ', kind: 'nonsense' });
  const e = validateInventory(i).join(); assert.match(e, /not written in Taml/); assert.match(e, /listed twice/); assert.match(e, /kind must be/);
  assert.match(validateInventory({ ...ta(), script: 'Latn' }).join(), /does not match the catalog/);
  const nfd = ta(); nfd.groups[0].characters[0].ch = 'é'; assert.match(validateInventory(nfd).join(), /NFC|not written/);
});
test('approval needs a source, two different humans, a date, and an unchanged inventory', () => {
  assert.deepEqual(approvalErrors(sign(ta())), []);
  assert.match(approvalErrors(sign(ta(), { reviewer: 'asha k' })).join(), /different person/);
  assert.match(approvalErrors(sign(ta(), { author: 'AI model' })).join(), /AI/);
  assert.match(approvalErrors(sign(ta(), { date: '' })).join(), /date/);
  const noSrc = sign(ta()); noSrc.source.publisher = ''; assert.match(approvalErrors(noSrc).join(), /source/);
  const changed = sign(ta()); changed.groups[0].characters.push({ ch: 'இ', kind: 'vowel' }); assert.match(approvalErrors(changed).join(), /changed after/);
  const empty = newInventory('ta'); empty.review = { status: 'approved', author: 'A', reviewer: 'B', date: '2026-12-02', hash: hash(empty) }; assert.match(approvalErrors(empty).join(), /empty/);
});
test('scaffold creates empty drafts, refuses duplicates and existing lessons; status counts stages', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-lang-')); fs.mkdirSync(path.join(root, 'content'));
  fs.writeFileSync(path.join(root, 'content/te.json'), '{}');
  const d = scaffold('ta', root); assert.ok(fs.existsSync(path.join(d, 'inventory.json'))); assert.ok(fs.existsSync(path.join(d, 'strokes.json')));
  assert.throws(() => scaffold('ta', root), /already/); assert.throws(() => scaffold('te', root), /lesson content/);
  const s = Object.fromEntries(status(root).map(r => [r.tag, r.stage])); assert.equal(s.ta, 'draft created'); assert.equal(s.te, 'lessons (unverified)'); assert.equal(s.fr, 'not started');
  fs.rmSync(root, { recursive: true });
});
test('the repository itself has no approved inventory it cannot justify', () => {
  const base = path.join(import.meta.dirname, '../content/drafts'); if (!fs.existsSync(base)) return;
  for (const t of fs.readdirSync(base)) { const f = path.join(base, t, 'inventory.json'); if (fs.existsSync(f)) assert.deepEqual(validateInventory(JSON.parse(fs.readFileSync(f, 'utf8'))), [], t); }
});

import { markEdited, lessonErrors, submit, approve, requestChanges, exportInventory, importInventory, integrityOf } from '../src/content/inventory.js';
const lesson = () => { const i = ta(); i.source = { title: 'Primary Tamil reader', publisher: 'State education board', url: '', year: 2020 }; i.groups.forEach(g => { g.objective = 'Recognise and say each letter'; }); return i; };
const D = '2026-12-03';
test('workflow: submit -> approve by a different person, with version and history', () => {
  const i = lesson(); assert.equal(i.version, 1);
  assert.ok(submit(i, 'Asha K', D).ok); assert.equal(i.review.status, 'in-review');
  const self = approve(i, 'asha k', D); assert.ok(!self.ok); assert.match(self.errors.join(), /different person/);
  assert.ok(approve(i, 'Ravi S', D).ok); assert.equal(i.review.status, 'approved'); assert.deepEqual(approvalErrors(i), []);
  assert.deepEqual(i.history.map(h => h.action), ['submitted for review', 'approved']); assert.equal(i.history[1].by, 'Ravi S');
});
test('workflow: every lesson needs an objective, the inventory needs a source, an AI cannot submit or approve', () => {
  const i = lesson(); i.groups[0].objective = ''; assert.match(submit(i, 'Asha', D).errors.join(), /objective/);
  const j = lesson(); j.source.publisher = ''; assert.match(submit(j, 'Asha', D).errors.join(), /source/);
  assert.match(submit(lesson(), 'AI model', D).errors.join(), /AI/); assert.match(submit(lesson(), '', D).errors.join(), /name is required/);
  const k = lesson(); submit(k, 'Asha', D); assert.match(approve(k, 'Claude', D).errors.join(), /AI/);
});
test('workflow: an assigned reviewer is the only one who can approve; changes can be requested with a note', () => {
  const i = lesson(); i.assignedReviewer = 'Ravi S'; submit(i, 'Asha', D);
  assert.match(approve(i, 'Mina', D).errors.join(), /assigned to Ravi S/); assert.ok(approve(i, 'ravi s', D).ok);
  const j = lesson(); submit(j, 'Asha', D); assert.ok(!requestChanges(j, 'Ravi', '', D).ok); assert.ok(requestChanges(j, 'Ravi', 'Check the third letter', D).ok);
  assert.equal(j.review.status, 'draft'); assert.equal(j.history.at(-1).note, 'Check the third letter');
});
test('versioning: editing a submitted or approved inventory returns it to draft as a new version', () => {
  const i = lesson(); submit(i, 'Asha', D); approve(i, 'Ravi', D);
  i.groups[0].characters.push({ ch: 'இ', kind: 'vowel' }); markEdited(i, 'Asha', D);
  assert.equal(i.review.status, 'draft'); assert.equal(i.version, 2); assert.match(i.history.at(-1).action, /edited after approved/); assert.ok(approvalErrors(i).length);
  assert.ok(!approve(i, 'Ravi', D).ok, 'cannot approve a draft');
  const j = lesson(); markEdited(j); assert.equal(j.version, 1, 'editing a draft does not bump the version');
});
test('content changed without markEdited cannot be approved or imported as approved', () => {
  const i = lesson(); submit(i, 'Asha', D); i.groups[0].characters.push({ ch: 'இ', kind: 'vowel' });
  assert.match(approve(i, 'Ravi', D).errors.join(), /changed after/);
  const k = lesson(); submit(k, 'Asha', D); approve(k, 'Ravi', D); const txt = JSON.parse(exportInventory(k)); txt.groups[0].characters.push({ ch: 'இ', kind: 'vowel' });
  assert.equal(importInventory(JSON.stringify(txt)).ok, false);
});
test('export and import round-trip and detect tampering and nonsense', () => {
  const i = lesson(); submit(i, 'Asha', D); const out = exportInventory(i), r = importInventory(out);
  assert.ok(r.ok, r.errors.join()); assert.deepEqual(r.inventory.groups, i.groups); assert.equal(integrityOf(r.inventory), JSON.parse(out).integrity);
  const t = JSON.parse(out); t.name = 'Changed'; assert.match(importInventory(JSON.stringify(t)).errors.join(), /integrity/);
  for (const bad of ['', '[]', '{"a":1}', 'null', '{"tag":"ta","groups":[],"review":{}}x']) assert.equal(importInventory(bad).ok, false, bad);
  assert.ok(importInventory(JSON.stringify({ ...i, integrity: undefined })).warnings.length);
  assert.deepEqual(lessonErrors(newInventory('ta')).length > 0, true);
});

import nodeCrypto from 'node:crypto'; import { sha256Hex } from '../src/content/sha256.js';
test('the browser-safe SHA-256 matches Node for empty, boundary-length, long and non-Latin input', () => {
  for (const t of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(63), 'a'.repeat(64), 'a'.repeat(1000), 'க்ஷ அ ஆ', '🙂 mixed العربية']) assert.equal(sha256Hex(t), nodeCrypto.createHash('sha256').update(t).digest('hex'), JSON.stringify(t.slice(0, 12)));
});

// ---- found by the independent audit (4 Dec) ----
import { isAiName as isAi2, approvalErrors as aErr2, importInventory as imp2, newInventory as new2 } from '../src/content/inventory.js';
test('AI-name check: real names that start with "ai" or "bot" are people; AI names are caught in either field', () => {
  for (const ok of ['Aisha Khan', 'Aiden', 'Aimee Roy', 'Botha', 'Rahul']) assert.equal(isAi2(ok), false, ok);
  for (const bad of ['GPT-5 model', 'Claude', 'AI', 'chatbot', 'The Model', 'Gemini']) assert.equal(isAi2(bad), true, bad);
});
test('import: unknown status or version types are refused (they are shown on the page)', () => {
  const inv = new2('en'); inv.review.status = '<img src=x onerror=alert(1)>';
  const r = imp2(JSON.stringify(inv)); assert.equal(r.ok, false); assert.ok(r.errors.some(e => /status/.test(e)));
  const v = new2('en'); v.version = '<b>1</b>'; assert.equal(imp2(JSON.stringify(v)).ok, false);
});
