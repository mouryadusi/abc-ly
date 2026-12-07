import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { supportLevel, LEVELS, levelRank } from '../src/i18n/support.js';
const content = { groups: [{ characters: ['a', 'b'] }] }, words = { status: 'draft', words: { a: { word: 'ab' } } };
const reviewed = { reviewer: 'A. Speaker', date: '2026-12-01' };
const approved = { content: { ...content, nativeReview: reviewed, educatorReviewed: true, educatorReview: reviewed }, words: { status: 'educator-reviewed', reviewer: 'E. Teacher', reviewedOn: '2026-12-02', words: words.words }, strokes: { approved: 2, total: 2 } };
const audio = { name: { verified: true, license: 'CC-BY 4.0' }, sound: { verified: true, license: 'CC-BY 4.0' }, word: { verified: true, license: 'CC-BY 4.0' } };
test('the ladder has six ordered levels', () => { assert.equal(LEVELS.length, 6); assert.deepEqual(LEVELS.map(levelRank), [0, 1, 2, 3, 4, 5]); });
test('each level needs its own evidence and everything below it', () => {
  assert.equal(supportLevel(null), 'planned'); assert.equal(supportLevel({ content: null }), 'planned');
  assert.equal(supportLevel({ content: { groups: [] } }), 'infrastructure');
  assert.equal(supportLevel({ content, words: null }), 'infrastructure');
  assert.equal(supportLevel({ content, words }), 'content-drafted');
  assert.equal(supportLevel({ content: { ...content, nativeReview: reviewed }, words }), 'native-reviewed');
  assert.equal(supportLevel(approved), 'educator-approved');
  assert.equal(supportLevel({ ...approved, audio, interfaceReview: reviewed }), 'fully-supported');
});
test('flags without a named reviewer and a date never promote a language', () => {
  assert.equal(supportLevel({ content: { ...content, nativeReview: { reviewer: '', date: '2026-12-01' } }, words }), 'content-drafted');
  assert.equal(supportLevel({ content: { ...content, nativeReview: { reviewer: 'X Y', date: 'yesterday' } }, words }), 'content-drafted');
  assert.equal(supportLevel({ content: { ...content, educatorReviewed: true }, words }), 'content-drafted');
  assert.equal(supportLevel({ ...approved, content: { ...approved.content, educatorReviewed: false } }), 'native-reviewed');
  assert.equal(supportLevel({ ...approved, strokes: { approved: 1, total: 2 } }), 'native-reviewed');
  assert.equal(supportLevel({ ...approved, words: { ...approved.words, status: 'draft' } }), 'native-reviewed');
  assert.equal(supportLevel({ ...approved, audio: { ...audio, sound: { verified: true, license: '' } }, interfaceReview: reviewed }), 'educator-approved');
  assert.equal(supportLevel({ ...approved, audio, interfaceReview: null }), 'educator-approved');
});
test('with the files in this repository no language is above content-drafted (no review is on file)', () => {
  for (const c of ['en', 'hi', 'te', 'ar']) {
    const content = JSON.parse(fs.readFileSync(`content/${c}.json`, 'utf8')), w = JSON.parse(fs.readFileSync(`content/words/${c}.json`, 'utf8'));
    assert.equal(supportLevel({ content, words: w, strokes: { approved: 0, total: 1 } }), 'content-drafted');
  }
});
test('the learning reports are current', async () => {
  const { build } = await import('../scripts/learning-report.mjs');
  for (const [f, t] of Object.entries(build())) assert.equal(fs.readFileSync(f, 'utf8'), t, `${f} is out of date (npm run learning:report)`);
});
