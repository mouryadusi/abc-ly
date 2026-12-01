import test from 'node:test';import assert from 'node:assert/strict';
import * as S from '../src/progress/store.js';
import {coverageScore,passes,G} from '../src/engine/coverage.js';
import {pairsForAge,buildDeck,createGame,pick,resolveMiss} from '../src/learning/memory.js';
import {makeChoice} from '../src/learning/puzzle.js';
import {earned} from '../src/learning/achievements.js';
const mem=(o={})=>({d:{...o},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=v},removeItem(k){delete this.d[k]}});
const seeded=s=>()=>(s=(s*1664525+1013904223)%4294967296)/4294967296;
const mk=()=>{const s=S.load(mem());const r=S.createProfile(s,{name:'Mira',age:'5-6',language:'te'},{id:'p1'});assert.ok(r.ok);return s};
test('profile: validation messages and limits',()=>{
  const s=S.load(mem());
  for(const [a,msg] of [[{name:'  ',age:'5-6',language:'te'},'name'],[{name:'A'.repeat(21),age:'5-6',language:'te'},'20'],[{name:'<b>',age:'5-6',language:'te'},'symbols'],[{name:'Ok',age:'9',language:'te'},'age'],[{name:'Ok',age:'5-6',language:''},'language']]){
    const r=S.createProfile(s,a);assert.equal(r.ok,false);assert.match(r.error,new RegExp(msg,'i'))}
  assert.equal(s.profiles.length,0);
  assert.ok(S.createProfile(s,{name:'Mira',age:'3-4',language:'en'},{id:'a'}).ok);
  assert.equal(S.createProfile(s,{name:'mira',age:'3-4',language:'en'}).ok,false);
  for(let i=1;i<S.MAX_CHILDREN;i++)assert.ok(S.createProfile(s,{name:'K'+i,age:'3-4',language:'en'},{id:'k'+i}).ok);
  assert.match(S.createProfile(s,{name:'Extra',age:'3-4',language:'en'}).error,/up to 8/)});
test('persistence: save then load returns the same state; corrupt storage falls back to fresh',()=>{
  const st=mem(),s=S.load(st);S.createProfile(s,{name:'Mira',age:'5-6',language:'ar'},{id:'p1'});assert.ok(S.save(st,s));
  assert.equal(S.load(st).profiles[0].name,'Mira');
  const bad=mem({[S.KEY]:'{not json'});assert.deepEqual(S.load(bad).profiles,[])});
test('migration: v1 progress is adopted by the first child only and v1 data is not deleted',()=>{
  const v1={te:{'అ':{seen:1,tp:1,gp:1,i:1,tried:2}}},st=mem({[S.V1_KEY]:JSON.stringify(v1)}),s=S.load(st);
  assert.ok(s.legacy);S.createProfile(s,{name:'Mira',age:'5-6',language:'te'},{id:'p1'});
  assert.equal(s.progress.p1.te['అ'].tp,1);assert.equal(s.legacy,null);
  S.createProfile(s,{name:'Ravi',age:'5-6',language:'te'},{id:'p2'});assert.deepEqual(s.progress.p2,{});
  assert.ok(st.getItem(S.V1_KEY))});
test('mastery needs trace + guided + two memory writes; a game alone never masters',()=>{
  const s=mk();const T=10;
  S.recordAttempt(s,'p1','te','అ',1,true,T);assert.equal(S.isMastered(S.rec(s,'p1','te','అ')),false);
  S.recordAttempt(s,'p1','te','అ',2,true,T);S.recordMemory(s,'p1','te','అ',true,T);assert.equal(S.isMastered(S.rec(s,'p1','te','అ')),false);
  S.recordMemory(s,'p1','te','అ',true,T);assert.equal(S.isMastered(S.rec(s,'p1','te','అ')),true);
  for(let i=0;i<9;i++)S.recordRecognition(s,'p1','te','ఆ',true);assert.equal(S.isMastered(S.rec(s,'p1','te','ఆ')),false)});
test('a failed attempt schedules revision today; a pass schedules a later day',()=>{
  const s=mk();S.recordAttempt(s,'p1','te','అ',1,false,50);assert.equal(S.rec(s,'p1','te','అ').due,50);
  S.recordAttempt(s,'p1','te','అ',1,true,50);assert.equal(S.rec(s,'p1','te','అ').due,51)});
test('summarize counts each stage separately and lists letters that need practice and are due',()=>{
  const s=mk(),chars=['అ','ఆ','ఇ'];S.markSeen(s,'p1','te','అ');S.recordAttempt(s,'p1','te','అ',1,true,5);S.recordAttempt(s,'p1','te','ఆ',1,false,5);S.recordRecognition(s,'p1','te','ఇ',true);
  const m=S.summarize(s,'p1',chars,'te',5);
  assert.deepEqual([m.total,m.introduced,m.recognised,m.traced,m.guided,m.memory,m.mastered],[3,2,1,1,0,0,0]);
  assert.deepEqual(m.needs,['ఆ']);assert.deepEqual(m.due,['ఆ'])});
test('data isolation: one child’s progress never appears in another’s summary',()=>{
  const s=mk();S.createProfile(s,{name:'Ravi',age:'5-6',language:'te'},{id:'p2'});S.recordAttempt(s,'p1','te','అ',1,true,1);
  assert.equal(S.summarize(s,'p2',['అ'],'te',1).traced,0)});
test('delete child removes their progress and moves the active child; export carries only that child',()=>{
  const s=mk();S.createProfile(s,{name:'Ravi',age:'5-6',language:'te'},{id:'p2'});S.markSeen(s,'p1','te','అ');S.markSeen(s,'p2','te','ఆ');
  const x=S.exportProfile(s,'p1',0);assert.equal(x.profile.name,'Mira');assert.ok(x.progress.te['అ']);assert.equal(x.progress.te['ఆ'],undefined);
  assert.ok(S.deleteProfile(s,'p2'));assert.equal(s.progress.p2,undefined);assert.equal(s.active,'p2'.length&&s.profiles[0].id);
  assert.equal(S.deleteProfile(s,'nope'),false)});
test('erase everything clears both storage keys',()=>{const st=mem({[S.KEY]:'x',[S.V1_KEY]:'y'});const s=S.eraseEverything(st);assert.deepEqual([st.getItem(S.KEY),st.getItem(S.V1_KEY),s.profiles.length],[null,null,0])});
// coverage: honest tracing check
const mask=f=>{const m=new Uint8Array(G*G);for(let y=0;y<G;y++)for(let x=0;x<G;x++)m[y*G+x]=f(x,y)?1:0;return m};
const bar=mask((x,y)=>x>=30&&x<=34&&y>=12&&y<=52);
test('coverage: tracing the shape passes; a small wobble passes; no ink gives null',()=>{
  assert.ok(passes(coverageScore(bar,bar)));
  assert.ok(passes(coverageScore(bar,mask((x,y)=>x>=32&&x<=35&&y>=12&&y<=52))));
  assert.equal(coverageScore(bar,new Uint8Array(G*G)),null)});
test('coverage: ink far away or a scribble that fills the page does not pass',()=>{
  assert.equal(passes(coverageScore(bar,mask((x,y)=>x>=4&&x<=8&&y>=12&&y<=52))),false);
  const s=coverageScore(bar,mask(()=>true));assert.ok(s.cov>=.99);assert.equal(passes(s),false)});
test('memory pairs: size grows with age; every card has exactly one partner',()=>{
  assert.deepEqual(['3-4','5-6','7-8','x'].map(pairsForAge),[3,4,6,4]);
  const d=buildDeck(['a','b','c','d','e','f','g'],6,seeded(3));assert.equal(d.length,12);
  const c={};d.forEach(x=>c[x.ch]=(c[x.ch]||0)+1);assert.ok(Object.values(c).every(n=>n===2))});
test('memory pairs: match, miss, ignore taps while two are open, and finish',()=>{
  const g=createGame([{ch:'a'},{ch:'b'},{ch:'a'},{ch:'b'}]);
  assert.equal(pick(g,0).event,'first');assert.equal(pick(g,0).event,'ignored');assert.equal(pick(g,1).event,'miss');assert.equal(pick(g,2).event,'ignored');
  resolveMiss(g);assert.equal(pick(g,0).event,'first');assert.equal(pick(g,2).event,'match');
  pick(g,1);const r=pick(g,3);assert.deepEqual([r.event,r.done,g.moves],['match',true,3])});
test('listen-and-find choice: one correct option, three same-group distractors',()=>{
  const g=['a','b','c','d','e'],rng=seeded(9);for(let i=0;i<100;i++){const q=makeChoice([g],rng);
    assert.equal(q.opts.length,4);assert.equal(new Set(q.opts).size,4);assert.ok(q.opts.includes(q.ans))}
  assert.equal(makeChoice([['a','b']]),null)});
test('achievements come from real progress only',()=>{
  const L={te:{name:'Telugu',groups:[{title:'Vowels',characters:['అ','ఆ']}]}};
  assert.deepEqual(earned({},L),[]);
  const ids=earned({te:{'అ':{seen:1,tp:1,gp:1,i:2,rg:1},'ఆ':{seen:1,tp:1}}},L).map(a=>a.id);
  for(const id of ['first-letter','first-trace','first-guided','first-memory','first-find','first-mastered','traced:te:0'])assert.ok(ids.includes(id),id);
  assert.ok(!ids.includes('five-mastered'))});
