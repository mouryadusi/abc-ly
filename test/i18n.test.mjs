import test from 'node:test';import assert from 'node:assert/strict';
import {STRINGS,UI_LANGS,DIR,NATIVE,t} from '../src/i18n/strings.js';
const keys=l=>Object.keys(STRINGS[l]).sort(),ph=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
test('four interface languages, arabic is rtl and the others ltr',()=>{
  assert.deepEqual(UI_LANGS,['en','te','hi','ar']);assert.equal(DIR.ar,'rtl');for(const l of ['en','te','hi'])assert.equal(DIR[l],'ltr')});
for(const l of ['te','hi','ar']) test(`${l}: has exactly the English keys`,()=>assert.deepEqual(keys(l),keys('en')));
for(const l of UI_LANGS) test(`${l}: no empty strings and placeholders match English`,()=>{
  for(const k of keys('en')){assert.ok(STRINGS[l][k].trim(),k);assert.equal(ph(STRINGS[l][k]),ph(STRINGS.en[k]),`${l}.${k}`)}});
const SCRIPT={te:/\p{Script=Telugu}/u,hi:/\p{Script=Devanagari}/u,ar:/\p{Script=Arabic}/u};
for(const [l,re] of Object.entries(SCRIPT)) test(`${l}: every string is written in the ${l} script, not left in English`,()=>{
  for(const k of keys('en')) assert.match(STRINGS[l][k],re,`${l}.${k}`)});
test('native names are written in their own script',()=>{assert.match(NATIVE.te,SCRIPT.te);assert.match(NATIVE.hi,SCRIPT.hi);assert.match(NATIVE.ar,SCRIPT.ar)});
test('t() fills placeholders and falls back to English, then to the key',()=>{
  assert.equal(t('en','rev.many',{n:3}),'3 letters are ready to revisit. You will write each one from memory.');
  assert.match(t('ar','rev.many',{n:3}),/^3 /);assert.equal(t('xx','nav.play'),'Play');assert.equal(t('en','no.such.key'),'no.such.key')});
test('English wording of strings the app and its tests rely on is unchanged',()=>{
  assert.equal(STRINGS.en['nav.parent'],'Grown-ups');assert.equal(STRINGS.en['gate.title'],'Grown-ups only')});
