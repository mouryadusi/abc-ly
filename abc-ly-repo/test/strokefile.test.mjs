import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {validateStrokeFile} from '../src/content/strokefile.js';
import {validateStrokeSet} from '../src/engine/strokes.js';
const load=c=>JSON.parse(fs.readFileSync(new URL(`../content/${c}.json`,import.meta.url),'utf8'));
const loadS=c=>JSON.parse(fs.readFileSync(new URL(`../content/strokes/${c}.json`,import.meta.url),'utf8'));
const te=load('te');
// SYNTHETIC: shape-only fixtures for gate tests; never real stroke data.
const set=o=>({char:'అ',writing:'ltr',source:{kind:'authored',reference:'Primer X p.1',reviewedBy:'Teacher Y'},strokes:[{order:1,points:[[10,10],[90,90]]}],...o});
const file=sets=>({language:'te',strokeSets:sets});
for(const c of ['te','hi','en','ar']) test(`${c}: shipped stroke file passes the gate`,()=>assert.deepEqual(validateStrokeFile(load(c),loadS(c)),[]));
test('gate accepts a reviewed set for a known character',()=>assert.deepEqual(validateStrokeFile(te,file([set()])),[]));
test('gate rejects fixtures, unknown characters, duplicates and wrong direction',()=>{
  const e=validateStrokeFile(te,file([set({source:{kind:'test-fixture'}}),set({char:'Z'}),set(),set(),set({writing:'rtl'})])).join('|');
  for(const s of ['only authored','not in te content','duplicate stroke set','differs from language direction']) assert.ok(e.includes(s),s)});
test('gate rejects a file for the wrong language',()=>assert.ok(validateStrokeFile(te,{language:'hi',strokeSets:[]}).length>0));
test('whitespace-only reference or reviewer is not accepted',()=>{
  assert.ok(validateStrokeSet(set({source:{kind:'authored',reference:'  ',reviewedBy:'Y'}})).length>0);
  assert.ok(validateStrokeSet(set({source:{kind:'authored',reference:'X',reviewedBy:' '}})).length>0)});
