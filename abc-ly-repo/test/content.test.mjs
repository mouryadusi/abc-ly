import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {validateLanguage} from '../src/content/validate.js';
const load=c=>JSON.parse(fs.readFileSync(new URL(`../content/${c}.json`,import.meta.url),'utf8'));
for(const c of ['te','hi','en','ar']) test(`${c}: shipped content validates`,()=>assert.deepEqual(validateLanguage(load(c)),[]));
test('te: vowels 14, vowel signs 2, consonants 35, conjunct kept separate',()=>{
  assert.deepEqual(load('te').groups.map(g=>g.characters.length),[14,2,35,1]);});
test('ar is rtl, en has 52 letters',()=>{assert.equal(load('ar').direction,'rtl');assert.equal(load('en').groups.flatMap(g=>g.characters).length,52)});
test('no language claims stroke data or recognition it does not have',()=>{
  for(const c of ['te','hi','en','ar']){const l=load(c);assert.equal(l.capabilities.strokeData,false);assert.equal(l.capabilities.evaluation,'coverage-only');assert.equal(l.educatorReviewed,false)}});
test('validator catches duplicates, non-NFC, wrong direction, empty groups',()=>{
  const bad={...load('ar'),direction:'ltr',groups:[{title:'x',characters:['ا','ا','e\u0301']},{title:'y',characters:[]}]};
  const e=validateLanguage(bad).join('|');
  for(const s of ['Arabic must be rtl','duplicate character','not NFC','group 1: empty']) assert.ok(e.includes(s),s)});
