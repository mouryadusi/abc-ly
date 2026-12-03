import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { LANGUAGES, byTag, GROUPS, RTL_SCRIPTS, SCRIPT_PROPERTY, statusOf, search, matches, noteRecent, toggleFavourite, favourites, recents, ordered, MAX_RECENT } from '../src/i18n/catalog.js';
import { STATUSES, check, advance, validateLedger } from '../src/i18n/workflow.js';
import { STRINGS, UI_LANGS } from '../src/i18n/strings.js';
import review from '../src/i18n/review.json' with { type: 'json' };
const ledger = JSON.parse(fs.readFileSync(new URL('../content/i18n/ledger.json', import.meta.url), 'utf8'));
const ctx = { ui: new Set(UI_LANGS), learning: new Set(['en', 'te', 'hi', 'ar']), review, strokes: { te: { approved: 0, total: 52 } } };

// The languages requested in the product brief, by English name as the brief lists them.
const REQUESTED = ['English','Telugu','Hindi','Tamil','Kannada','Malayalam','Bengali','Marathi','Gujarati','Punjabi','Odia','Assamese','Urdu','Sanskrit','Kashmiri','Konkani','Nepali','Sindhi','Manipuri (Meitei)','Bodo','Dogri','Santali','Maithili',
'Spanish','French','German','Italian','Portuguese','British English','Dutch','Swedish','Norwegian (Bokmål)','Danish','Finnish','Icelandic','Irish','Welsh','Polish','Czech','Slovak','Hungarian','Romanian','Bulgarian','Greek','Croatian','Serbian','Slovenian','Ukrainian','Russian','Lithuanian','Latvian','Estonian','Albanian','Basque','Catalan','Galician','Turkish',
'Arabic','Persian (Farsi)','Hebrew','Kurdish (Sorani)','Pashto','Azerbaijani','Kazakh','Uzbek','Kyrgyz','Tajik','Armenian','Georgian',
'Chinese (Simplified)','Chinese (Traditional)','Japanese','Korean','Mongolian',
'Indonesian','Malay','Vietnamese','Thai','Burmese','Khmer','Lao','Filipino','Cebuano',
'Swahili','Amharic','Yoruba','Igbo','Hausa','Somali','Zulu','Xhosa','Afrikaans','Shona','Kinyarwanda','Malagasy','Sesotho','Setswana','Wolof',
'Haitian Creole','Esperanto','Latin','Luxembourgish','Maltese','Māori','Samoan','Tongan','Fijian'];

test('every requested language is in the catalog, exactly once', () => {
  const names = LANGUAGES.map(l => l.english);
  for (const n of REQUESTED) assert.equal(names.filter(x => x === n).length, 1, n);
  assert.equal(LANGUAGES.length, REQUESTED.length);
});
test('tags are unique, well-formed BCP 47, and groups exist', () => {
  const seen = new Set();
  for (const l of LANGUAGES) {
    assert.match(l.tag, /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?$/, l.tag);
    assert.ok(!seen.has(l.tag), `duplicate ${l.tag}`); seen.add(l.tag);
    assert.ok(GROUPS[l.group], l.tag);
    assert.ok(Intl.getCanonicalLocales(l.tag).length === 1, `${l.tag} is not a valid locale`);
  }
});
test('direction follows the script, and native names are written in that script', () => {
  for (const l of LANGUAGES) {
    assert.equal(l.dir, RTL_SCRIPTS.has(l.script) ? 'rtl' : 'ltr', `${l.tag} direction`);
    const prop = SCRIPT_PROPERTY[l.script]; assert.ok(prop, `${l.tag}: script ${l.script} not mapped`);
    assert.ok(new RegExp(`\\p{scx=${prop}}`, 'u').test(l.native), `${l.tag}: "${l.native}" is not in ${l.script}`);
    assert.equal(l.native, l.native.normalize('NFC'), `${l.tag} native name is not NFC`);
    if (l.script !== 'Latn') assert.ok(!/^[\x00-\x7f]+$/.test(l.native), `${l.tag} native name is plain ASCII`);
  }
});
test('right-to-left languages are exactly the Arabic-script and Hebrew ones', () => {
  assert.deepEqual(LANGUAGES.filter(l => l.dir === 'rtl').map(l => l.tag).sort(), ['ar', 'ckb', 'fa', 'he', 'ks', 'ps', 'sd', 'ur']);
});
test('honest status: only the four languages with lesson content are previews; nothing is "fully supported"', () => {
  const tiers = Object.groupBy(LANGUAGES, l => statusOf(l.tag, ctx).tier);
  assert.deepEqual(tiers['learning-preview'].map(l => l.tag).sort(), ['ar', 'en', 'hi', 'te']);
  assert.equal(tiers.planned.length, LANGUAGES.length - 4);
  for (const l of LANGUAGES) { const s = statusOf(l.tag, ctx); assert.equal(s.fullySupported, false); if (s.tier === 'planned') assert.equal(s.interface, 'not-translated'); }
  assert.equal(statusOf('te', ctx).interface, 'machine-draft'); assert.equal(statusOf('en', ctx).interface, 'source');
  assert.equal(statusOf('te', ctx).strokesApproved, 0);
});
test('every language the app offers has a catalog entry whose script matches its lesson file', () => {
  for (const c of ['en', 'te', 'hi', 'ar']) {
    const f = JSON.parse(fs.readFileSync(new URL(`../content/${c}.json`, import.meta.url), 'utf8'));
    assert.ok(byTag.has(c)); assert.equal(byTag.get(c).dir, f.direction, c);
    assert.equal(byTag.get(c).native, f.nativeName, c);
  }
});
test('search finds by native script, English name, tag and ignores accents and case', () => {
  assert.deepEqual(search('తెలుగు').map(l => l.tag), ['te']); assert.ok(search('HINDI').some(l => l.tag === 'hi'));
  assert.ok(search('espanol').some(l => l.tag === 'es')); assert.ok(search('maori').some(l => l.tag === 'mi'));
  assert.ok(search('العربية').some(l => l.tag === 'ar')); assert.equal(search('').length, LANGUAGES.length); assert.equal(search('zzzzqq').length, 0);
  assert.ok(matches('sr-Cyrl', 'serbian') && matches('sr-Cyrl', 'Српски'));
});
test('favourites and recents: known tags only, no duplicates, newest first, capped', () => {
  const p = {};
  for (const t of ['te', 'hi', 'ar', 'en', 'es', 'fr', 'te']) noteRecent(p, t);
  assert.deepEqual(recents(p), ['te', 'fr', 'es', 'en', 'ar']); assert.equal(recents(p).length, MAX_RECENT);
  noteRecent(p, 'xx'); assert.ok(!recents(p).includes('xx'));
  assert.equal(toggleFavourite(p, 'ta'), true); assert.deepEqual(favourites(p), ['ta']); assert.equal(toggleFavourite(p, 'ta'), false); assert.equal(toggleFavourite(p, 'nope'), false);
  assert.deepEqual(favourites({ langFav: ['ta', 'ta', 'bad', 7] }), ['ta'], 'corrupt stored data is cleaned');
});
test('directory order: favourites, recents, usable languages, then the rest', () => {
  const p = {}; toggleFavourite(p, 'ta'); noteRecent(p, 'fr');
  const o = ordered(p, ctx).map(l => l.tag);
  assert.deepEqual(o.slice(0, 2), ['ta', 'fr']); assert.deepEqual(o.slice(2, 6).sort(), ['ar', 'en', 'hi', 'te']);
  assert.equal(o.length, LANGUAGES.length); assert.equal(new Set(o).size, o.length);
});
test('the app interface languages are a subset of the catalog and have complete strings', () => {
  for (const c of UI_LANGS) { assert.ok(byTag.has(c)); assert.ok(Object.keys(STRINGS.en).every(k => /\.(one|other)$/.test(k) || k in STRINGS[c]) ); }
});

// ---- translation workflow ----
const D = '2026-12-02';
test('workflow: machine drafts cannot be promoted by an AI or without the right role', () => {
  const r = { status: 'machine-draft', author: 'AI model' };
  assert.ok(check(r, { to: 'human-translated', by: 'AI model', role: 'translator', on: D }).length);
  assert.ok(check(r, { to: 'human-translated', by: 'Asha', role: 'native-reviewer', on: D }).length, 'wrong role');
  assert.ok(check(r, { to: 'approved', by: 'Asha', role: 'approver', on: D }).length, 'no skipping rungs');
  assert.ok(check(r, { to: 'human-translated', by: 'Asha', role: 'translator' }).length, 'date required');
  assert.deepEqual(check(r, { to: 'human-translated', by: 'Asha', role: 'translator', on: D }), []);
});
test('workflow: the full ladder, with a reviewer who is not the translator, builds a history', () => {
  let r = { status: 'machine-draft', author: 'Asha', history: [] };
  for (const [to, by, role] of [['human-translated', 'Asha', 'translator'], ['native-reviewed', 'Ravi', 'native-reviewer'], ['educationally-reviewed', 'Mina', 'educator'], ['approved', 'Sam', 'approver']]) {
    const x = advance(r, { to, by, role, on: D }); assert.ok(x.ok, JSON.stringify(x)); r = x.record;
  }
  assert.equal(r.status, 'approved'); assert.equal(r.history.length, 4);
  assert.ok(!advance({ status: 'human-translated', author: 'Asha' }, { to: 'native-reviewed', by: 'Asha', role: 'native-reviewer', on: D }).ok, 'self-review refused');
  assert.deepEqual(STATUSES.slice(0, 2), ['not-translated', 'machine-draft']);
});
test('ledger: valid as committed; catches forged or overlong entries', () => {
  assert.deepEqual(validateLedger(ledger.entries, STRINGS), []);
  assert.ok(validateLedger({ 'te:nav.play': { status: 'approved', history: [{ status: 'approved', by: 'x', role: 'approver', on: D }] } }, STRINGS).length, 'forged approval');
  assert.ok(validateLedger({ 'te:no.such': { status: 'machine-draft' } }, STRINGS).length);
  assert.ok(validateLedger({ 'te:nav.play': { status: 'machine-draft', maxChars: 1 } }, STRINGS).length);
});
test('no language other than the existing review file claims a reviewer', () => {
  for (const [l, r] of Object.entries(review)) if (l !== 'note') assert.ok(!r.reviewer && ['draft', 'source'].includes(r.status), l);
});
