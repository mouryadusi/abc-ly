import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { supportLevel, LEVELS, levelRank } from '../src/i18n/support.js';
const content = { groups: [{ characters: ['a', 'b'] }] }, words = { status: 'draft', words: { a: { word: 'ab' } } };
const rv = { reviewer: 'A. Speaker', date: '2026-12-01' };
const audio = { name: { verified: true, license: 'CC-BY 4.0' }, sound: { verified: true, license: 'CC-BY 4.0' }, word: { verified: true, license: 'CC-BY 4.0' } };
const reviewed = { ui: true, content: { ...content, nativeReview: rv }, words, audio, interfaceReview: rv };
const verified = { ...reviewed, content: { ...reviewed.content, educatorReviewed: true, educatorReview: rv }, words: { status: 'educator-reviewed', reviewer: 'E. Teacher', reviewedOn: '2026-12-02', words: words.words }, strokes: { approved: 2, total: 2 } };
test('the ladder has the six levels in order', () => { assert.deepEqual(LEVELS, ['planned', 'interface-translated', 'content-available', 'audio-available', 'native-reviewed', 'fully-verified']); assert.deepEqual(LEVELS.map(levelRank), [0, 1, 2, 3, 4, 5]); });
test('each level needs its own evidence and everything below it', () => {
  assert.equal(supportLevel(null), 'planned'); assert.equal(supportLevel({ ui: false, content, words }), 'planned');
  assert.equal(supportLevel({ ui: true, content: null, words: null }), 'interface-translated');
  assert.equal(supportLevel({ ui: true, content, words: null }), 'interface-translated');
  assert.equal(supportLevel({ ui: true, content, words }), 'content-available');
  assert.equal(supportLevel({ ui: true, content, words, audio }), 'audio-available');
  assert.equal(supportLevel(reviewed), 'native-reviewed');
  assert.equal(supportLevel(verified), 'fully-verified');
});
test('a translation alone is never support: strings without content stay at interface-translated', () => {
  assert.equal(supportLevel({ ui: true }), 'interface-translated');
});
test('flags without a named reviewer and a date, or audio without a licence, never promote a language', () => {
  const noAudio = { ui: true, content: { ...content, nativeReview: rv }, words, interfaceReview: rv };
  assert.equal(supportLevel(noAudio), 'content-available', 'a review does not replace verified audio on the ladder');
  assert.equal(supportLevel({ ...reviewed, content: { ...content, nativeReview: { reviewer: '', date: '2026-12-01' } } }), 'audio-available');
  assert.equal(supportLevel({ ...reviewed, content: { ...content, nativeReview: { reviewer: 'X Y', date: 'yesterday' } } }), 'audio-available');
  assert.equal(supportLevel({ ...reviewed, interfaceReview: null }), 'audio-available');
  assert.equal(supportLevel({ ui: true, content, words, audio: { ...audio, sound: { verified: true, license: '' } } }), 'content-available');
  assert.equal(supportLevel({ ui: true, content, words, audio: { ...audio, word: { verified: false, license: 'CC0' } } }), 'content-available');
  assert.equal(supportLevel({ ...verified, strokes: { approved: 1, total: 2 } }), 'native-reviewed');
  assert.equal(supportLevel({ ...verified, content: { ...verified.content, educatorReviewed: false } }), 'native-reviewed');
  assert.equal(supportLevel({ ...verified, words: { ...verified.words, status: 'draft' } }), 'native-reviewed');
});
test('with the files in this repository no language is above content-available (no audio, no review is on file)', () => {
  for (const c of ['en', 'hi', 'te', 'ar']) {
    const content = JSON.parse(fs.readFileSync(`content/${c}.json`, 'utf8')), w = JSON.parse(fs.readFileSync(`content/words/${c}.json`, 'utf8'));
    assert.equal(supportLevel({ ui: true, content, words: w, strokes: { approved: 0, total: 1 } }), 'content-available');
  }
});
test('the learning reports are current', async () => {
  const { build } = await import('../scripts/learning-report.mjs');
  for (const [f, t] of Object.entries(build())) assert.equal(fs.readFileSync(f, 'utf8'), t, `${f} is out of date (npm run learning:report)`);
});
