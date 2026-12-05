import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {GAP,grade,isDue,dueList,dayNumber} from '../src/learning/srs.js';
import {makePuzzle} from '../src/learning/puzzle.js';
const load=c=>JSON.parse(fs.readFileSync(new URL(`../content/${c}.json`,import.meta.url),'utf8'));
const seeded=s=>()=>(s=(s*1664525+1013904223)%4294967296)/4294967296;
test('grade: pass climbs one box and schedules the matching gap, capped at the last box',()=>{
  const r={};grade(r,true,100);assert.deepEqual([r.b,r.due],[1,101]);
  for(let i=1;i<=9;i++)grade(r,true,100+i*40);assert.equal(r.b,GAP.length-1);assert.equal(r.due,100+9*40+30)}); // each pass on a later day, when the letter is due
test('grade: repeating a pass on the same day does not climb or push the review further away',()=>{
  const r={};grade(r,true,100);for(let i=0;i<9;i++)grade(r,true,100);assert.deepEqual([r.b,r.due],[1,101]);
  grade(r,false,100);assert.deepEqual([r.b,r.due],[0,100],'a miss still resets at once')});
test('grade: a miss returns the letter to box 0 and due today',()=>{const r={b:4,due:200};grade(r,false,150);assert.deepEqual([r.b,r.due],[0,150])});
test('isDue: untouched letters are not due; attempted letters and old v1 records are',()=>{
  assert.equal(isDue(undefined,10),false);assert.equal(isDue({seen:1,tried:0,i:0},10),false);
  assert.equal(isDue({tried:2},10),true);assert.equal(isDue({b:2,due:11},10),false);assert.equal(isDue({b:2,due:10},10),true)});
test('dueList keeps the language order',()=>{
  assert.deepEqual(dueList(['a','b','c'],{c:{tried:1},a:{tried:1}},5),['a','c'])});
test('dayNumber is whole days since the epoch',()=>assert.equal(dayNumber(86400000*3+5),3));
for(const c of ['te','hi','en','ar']) test(`${c}: 200 seeded puzzles are valid`,()=>{
  const groups=load(c).groups.map(g=>g.characters),rng=seeded(7);
  for(let i=0;i<200;i++){const p=makePuzzle(groups,rng);
    assert.equal(p.run.length,5);assert.ok(p.hole>=1&&p.hole<=3);assert.equal(p.run[p.hole],p.ans);
    assert.equal(p.opts.length,4);assert.equal(new Set(p.opts).size,4);assert.equal(p.opts.filter(o=>o===p.ans).length,1);
    assert.ok(p.opts.filter(o=>o!==p.ans).every(o=>!p.run.includes(o)));
    // the run must be consecutive characters of one group, in the language's own order
    const g=groups.find(x=>x.includes(p.run[0]));const s=g.indexOf(p.run[0]);assert.deepEqual(g.slice(s,s+5),p.run)}});
test('makePuzzle returns null when no group is long enough',()=>assert.equal(makePuzzle([['a','b']]),null));
