import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const load=c=>JSON.parse(fs.readFileSync(new URL(`../content/${c}.json`,import.meta.url),'utf8'));
const chars=l=>l.groups.flatMap(g=>g.characters);
const SCRIPT={te:/^\p{Script=Telugu}+$/u,hi:/^\p{Script=Devanagari}+$/u,ar:/^\p{Script=Arabic}+$/u,en:/^\p{Script=Latin}+$/u};
for(const c of Object.keys(SCRIPT)) test(`${c}: every character belongs to the language's own script (no lookalikes)`,()=>{
  for(const ch of chars(load(c))) assert.match(ch,SCRIPT[c],`${JSON.stringify(ch)} (${[...ch].map(x=>'U+'+x.codePointAt(0).toString(16)).join(' ')})`)});
test('Arabic: 28 letters, rtl, first letters in the traditional order',()=>{
  const l=load('ar'),all=chars(l);assert.equal(l.direction,'rtl');assert.equal(all.length,28);
  assert.deepEqual(all.slice(0,6),['ا','ب','ت','ث','ج','ح'])});
test('Telugu: vowels appear in the traditional order',()=>assert.deepEqual(load('te').groups[0].characters,'అ ఆ ఇ ఈ ఉ ఊ ఋ ౠ ఎ ఏ ఐ ఒ ఓ ఔ'.split(' ')));
test('Hindi: vowels start in the traditional order',()=>assert.deepEqual(load('hi').groups[0].characters.slice(0,6),'अ आ इ ई उ ऊ'.split(' ')));
test('English: upper case then lower case, each A to Z in order',()=>{
  const g=load('en').groups.flatMap(x=>x.characters),up='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),lo=up.map(x=>x.toLowerCase());
  assert.deepEqual([...g].sort(),[...up,...lo].sort());
  const upIdx=up.map(x=>g.indexOf(x)),loIdx=lo.map(x=>g.indexOf(x));
  assert.deepEqual(upIdx,[...upIdx].sort((a,b)=>a-b));assert.deepEqual(loIdx,[...loIdx].sort((a,b)=>a-b))});
test('every language declares a font stack for its script',()=>{
  const want={te:/Telugu/,hi:/Devanagari/,ar:/Arabic/};
  for(const [c,re] of Object.entries(want)) assert.match(load(c).font,re)});
