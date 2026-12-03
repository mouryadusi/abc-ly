import test from 'node:test';import assert from 'node:assert/strict';
import {STRINGS,UI_LANGS,DIR,NATIVE,t,tp,requiredCategories,PLURAL_CATEGORIES} from '../src/i18n/strings.js';
const fam=k=>{const m=k.match(/^(.*)\.(zero|one|two|few|many|other)$/);return m&&m[1]};
const keys=l=>Object.keys(STRINGS[l]).sort(),ph=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
test('four interface languages, arabic is rtl and the others ltr',()=>{
  assert.deepEqual(UI_LANGS,['en','te','hi','ar']);assert.equal(DIR.ar,'rtl');for(const l of ['en','te','hi'])assert.equal(DIR[l],'ltr')});
// Messages that depend on a count are families key.<category>. English has one/other; each language needs
// exactly the categories its own plural rules use (Arabic: zero, one, two, few, many, other).
const plain=l=>keys(l).filter(k=>!fam(k)),families=l=>[...new Set(keys(l).filter(fam).map(fam))].sort();
for(const l of ['te','hi','ar']) test(`${l}: has exactly the English keys, and each count message has the plural forms ${l} needs`,()=>{
  assert.deepEqual(plain(l),plain('en'));assert.deepEqual(families(l),families('en'));
  for(const f of families('en')){const have=keys(l).filter(k=>fam(k)===f).map(k=>k.split('.').pop()).sort();assert.deepEqual(have,[...requiredCategories(l)].sort(),`${l}.${f}`)}});
test('English count messages exist for one and other',()=>{for(const f of families('en'))assert.deepEqual(keys('en').filter(k=>fam(k)===f).map(k=>k.split('.').pop()).sort(),['one','other'],f)});
for(const l of UI_LANGS) test(`${l}: no empty strings and placeholders match English`,()=>{
  for(const k of keys('en')){assert.ok(STRINGS[l][k].trim(),k);if(fam(k)){const allowed=new Set(ph(STRINGS.en[k]).split(',').filter(Boolean));for(const p of ph(STRINGS[l][k]).split(',').filter(Boolean))assert.ok(allowed.has(p),`${l}.${k}`)} // a plural form may drop {n} ("one letter")
  else assert.equal(ph(STRINGS[l][k]),ph(STRINGS.en[k]),`${l}.${k}`)}});
const SCRIPT={te:/\p{Script=Telugu}/u,hi:/\p{Script=Devanagari}/u,ar:/\p{Script=Arabic}/u};
for(const [l,re] of Object.entries(SCRIPT)) test(`${l}: every string is written in the ${l} script, not left in English`,()=>{
  for(const k of keys('en')) assert.match(STRINGS[l][k],re,`${l}.${k}`)});
test('native names are written in their own script',()=>{assert.match(NATIVE.te,SCRIPT.te);assert.match(NATIVE.hi,SCRIPT.hi);assert.match(NATIVE.ar,SCRIPT.ar)});
test('t() fills placeholders and falls back to English, then to the key',()=>{
  assert.equal(t('en','rev.other',{n:3}),'3 letters are ready to revisit. You will write each one from memory.');
  assert.match(t('ar','rev.few',{n:3}),/^3 /);assert.equal(t('xx','nav.play'),'Play');assert.equal(t('en','no.such.key'),'no.such.key')});
test('English wording of strings the app and its tests rely on is unchanged',()=>{
  assert.equal(STRINGS.en['nav.parent'],'Grown-ups');assert.equal(STRINGS.en['gate.title'],'Grown-ups only')});
test('tp(): Arabic uses all six plural forms, English and Telugu two, and unknown languages fall back to English',()=>{
  const ar=n=>tp('ar','rev',n);
  assert.match(ar(0),/^لا /);assert.match(ar(1),/^حرف واحد/);assert.match(ar(2),/^حرفان/);assert.match(ar(3),/^3 حروف/);assert.match(ar(10),/^10 حروف/);
  assert.match(ar(11),/^11 حرفًا/);assert.match(ar(99),/^99 حرفًا/);assert.match(ar(100),/^100 حرف جاهز/);assert.match(ar(102),/^102 حرف جاهز/);
  assert.equal(tp('en','lang.count',1),'1 language');assert.equal(tp('en','lang.count',107),'107 languages');
  assert.equal(tp('te','lang.count',1),'1 భాష');assert.equal(tp('hi','lang.count',5),'5 भाषाएँ');
  assert.equal(tp('xx','lang.count',1),'1 language');assert.equal(tp('en','nothing',2),'nothing');
  assert.deepEqual(PLURAL_CATEGORIES.filter(c=>requiredCategories('ar').includes(c)),PLURAL_CATEGORIES);
});
