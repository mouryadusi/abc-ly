import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {validateStrokeFile} from '../src/content/strokefile.js';
import {validateStrokeSet,strokeHash,isApproved} from '../src/engine/strokes.js';
const load=c=>JSON.parse(fs.readFileSync(new URL(`../content/${c}.json`,import.meta.url),'utf8'));
const loadS=c=>JSON.parse(fs.readFileSync(new URL(`../content/strokes/${c}.json`,import.meta.url),'utf8'));
const te=load('te');
// SYNTHETIC: shape-only fixtures for gate tests; never real stroke data.
const draft=o=>({char:'అ',writing:'ltr',frame:{font:'Noto Sans Telugu',scale:0.62},source:{kind:'authored',reference:'Primer X p.1',reviewedBy:'Teacher Y'},strokes:[{order:1,points:[[10,10],[90,90]]}],...o});
const approve=(s,r)=>({...s,review:{status:'approved',author:'Author Z',reviewer:'Teacher Y',reviewedOn:'2026-01-02',contentHash:strokeHash(s),...r}});
const set=o=>approve(draft(o));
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

test('gate rejects sets without a recorded approval',()=>{
  assert.ok(validateStrokeFile(te,file([draft()])).join('|').includes('no educator review'));
  for(const status of ['submitted','changes-requested','made-up']) assert.ok(validateStrokeFile(te,file([approve(draft(),{status})])).length>0,status)});
test('approval needs a second person, a date and a name that matches',()=>{
  assert.equal(isApproved(set()),true);
  assert.equal(isApproved(approve(draft(),{author:'teacher y '})),false,'self approval');
  assert.equal(isApproved(approve(draft(),{reviewedOn:'yesterday'})),false);
  assert.equal(isApproved(approve(draft(),{reviewer:' '})),false);
  assert.equal(isApproved(approve(draft(),{reviewer:'Someone Else'})),false)});
test('editing strokes, character, reference or frame after review cancels the approval',()=>{
  for(const edit of [{strokes:[{order:1,points:[[10,10],[90,89]]}]},{char:'ఆ'},{source:{kind:'authored',reference:'Other book',reviewedBy:'Teacher Y'}},{frame:{font:'X',scale:0.8}}])
    assert.equal(isApproved({...set(),...edit}),false,JSON.stringify(edit))});
test('the shipping gate requires strokes drawn over the same model letter the app shows',()=>{
  for(const frame of [undefined,{font:'Noto Sans Telugu',scale:0.8},{font:'Other Font',scale:0.62}])
    assert.ok(validateStrokeFile(te,file([approve(draft({frame}))])).join('|').includes('model letter'),JSON.stringify(frame))});
test('a test fixture can never be approved',()=>assert.equal(isApproved(approve(draft({source:{kind:'test-fixture'}}))),false));
