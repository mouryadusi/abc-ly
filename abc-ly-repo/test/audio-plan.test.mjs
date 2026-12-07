// Which sound plays for which content. Pure rules (src/audio/plan.js) plus the per-language consequences.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planAudio, pickVoice, KINDS } from '../src/audio/plan.js';
const CODES = ['en', 'hi', 'te', 'ar'];
const L = Object.fromEntries(CODES.map(c => [c, JSON.parse(fs.readFileSync(`content/${c}.json`, 'utf8'))]));
const W = Object.fromEntries(CODES.map(c => [c, JSON.parse(fs.readFileSync(`content/words/${c}.json`, 'utf8')).words]));
const VOICES = [{ lang: 'en-US', name: 'E' }, { lang: 'hi-IN', name: 'H' }, { lang: 'te-IN', name: 'T' }, { lang: 'ar-SA', name: 'A' }];
const plan = (c, kind, item, text, extra = {}) => planAudio({ kind, item, text, speechLang: L[c].speechLang, capability: L[c].capabilities.audio, voices: VOICES, ...extra });

test('name and word are read by the voice of the SAME language, with exactly the on-screen text', () => {
  for (const c of CODES) {
    for (const g of L[c].groups) for (const ch of g.characters) {
      const p = plan(c, 'name', ch); assert.equal(p.source, 'device'); assert.equal(p.text, ch); assert.ok(p.voiceLang.toLowerCase().startsWith(L[c].speechLang), `${c} ${ch}`);
    }
    for (const [ch, w] of Object.entries(W[c])) { const p = plan(c, 'word', ch, w.word); assert.equal(p.text, w.word); assert.ok(p.voiceLang.toLowerCase().startsWith(L[c].speechLang)); }
  }
});
test('a letter SOUND is never produced by a device voice; it needs a recording', () => {
  for (const c of CODES) for (const ch of L[c].groups[0].characters) {
    const p = plan(c, 'sound', ch); assert.equal(p.source, 'none'); assert.equal(p.reason, 'sound-needs-recording');
    assert.equal(plan(c, 'sound', ch, undefined, { recorded: true }).source, 'recording');
  }
});
test('no fallback to another language: without a matching voice nothing is spoken', () => {
  for (const c of ['hi', 'te', 'ar']) { const p = plan(c, 'name', L[c].groups[0].characters[0], undefined, { voices: [{ lang: 'en-US', name: 'E' }] }); assert.equal(p.source, 'none'); assert.equal(p.reason, 'no-voice'); }
  assert.equal(pickVoice([{ lang: 'hi-IN' }], 'te'), null);
  assert.equal(pickVoice([{ lang: 'hi_IN' }], 'hi').lang, 'hi_IN');
  assert.equal(pickVoice([{ lang: 'ar-SA' }], 'en'), null);
});
test('a recording of the same kind always wins; a name recording never stands in for a sound or a word', () => {
  assert.equal(plan('hi', 'name', 'क', undefined, { recorded: true }).source, 'recording');
  assert.equal(plan('hi', 'word', 'क', 'कमल', { recorded: true }).source, 'recording');
});
test('unavailable cases say why: no speech engine, language marked as having no audio, unknown kind', () => {
  assert.equal(plan('hi', 'name', 'क', undefined, { speechAvailable: false }).reason, 'no-speech');
  assert.equal(planAudio({ kind: 'name', item: 'क', speechLang: 'hi', capability: 'none', voices: VOICES }).reason, 'no-audio-for-language');
  assert.equal(plan('hi', 'name', '').reason, 'no-item');
  assert.throws(() => plan('hi', 'whisper', 'क'));
  assert.deepEqual(KINDS, ['name', 'sound', 'word']);
});
test('every shipped language is honestly marked as unverified audio', () => {
  for (const c of CODES) assert.equal(L[c].capabilities.audio, 'device-tts-unverified');
  for (const c of CODES) assert.equal(plan(c, 'name', L[c].groups[0].characters[0]).status, 'device-voice-unverified');
});
