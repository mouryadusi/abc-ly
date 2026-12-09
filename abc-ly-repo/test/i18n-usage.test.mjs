import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {STRINGS,UI_LANGS} from '../src/i18n/strings.js';
import {STICKERS} from '../src/learning/rewards.js';
import {BUDDIES,AGE_BANDS} from '../src/progress/store.js';
import {validateWords} from '../src/content/words.js';
const GAMES=['missing','pairs','listen','pop','order','build','count','sums'];
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const review=JSON.parse(read('../src/i18n/review.json'));
// Every file under web/js is app source, so a new screen cannot slip past these checks.
const walk=dir=>fs.readdirSync(new URL(dir,import.meta.url),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+e.name+'/'):[dir+e.name]);
const appSrc=()=>walk('../web/js/').map(read).join('\n');
// Any quoted literal that starts like a string key (known first segment, then a dot) must be a real key,
// whether it is passed to T() directly, chosen by a ternary or kept in a lookup table.
const NS=new Set(Object.keys(STRINGS.en).filter(k=>k.includes('.')).map(k=>k.split('.')[0]));
const literals=()=>[...appSrc().matchAll(/'([a-z0-9][\w-]*(?:\.[\w-]*)+)'/gi)].map(m=>m[1]).filter(k=>NS.has(k.split('.')[0]));
const FAMILIES={
  'voice.kind.':['name','sound','word'],
  'forms.':['isolated','initial','medial','final'],'stage.':['discover','trace','guided','memory'],'instr.':['1','2','3'],'theme.':['system','light','dark'],'langname.':['en','te','hi','ar'],
  'world.':['en','te','hi','ar'],'home.go.sub.':['review','play','done'],'colour.':['1','2','3','4'],'sticker.':STICKERS.map(x=>x.id),
  'ob.promise.':['private','calm','honest'].flatMap(x=>[x+'.title',x+'.body']),'buddy.':BUDDIES,'age.plan.':AGE_BANDS,
  'ctl.':['sound','calm','words'].flatMap(x=>[x,x+'.help']),'play.':GAMES.flatMap(g=>[g+'.title'])};
test('every key written in the app exists in the English table',()=>{
  const used=literals();assert.ok(new Set(used).size>150,'expected to find the app\'s string keys, found '+new Set(used).size);
  for(const k of used) if(!k.endsWith('.')) assert.ok(k in STRINGS.en||(k+'.other') in STRINGS.en,'missing in English: '+k)}); // a count message is stored as key.one/key.other
test('every dynamic key family the app builds is declared here and complete in all four languages',()=>{
  const built=[...new Set([...appSrc().matchAll(/\bT\(\s*'([\w.-]+\.)'\s*\+/g)].map(m=>m[1]))];
  for(const f of built) assert.ok(f in FAMILIES,'a new dynamic key family needs a list here: '+f);
  for(const [f,ends] of Object.entries(FAMILIES)) for(const l of UI_LANGS) for(const e of ends) assert.ok(f+e in STRINGS[l],`${l} lacks ${f+e}`)});
test('badges, language names and store errors exist in all four languages',()=>{
  const keys=['en','te','hi','ar'].map(x=>'langname.'+x).concat(['err.name.empty','err.name.long','err.name.symbols','err.age','err.lang','err.max','err.dupe','err.import.file']);
  for(const b of ['first-letter','first-trace','first-guided','first-memory','first-find','first-mastered','five-mastered','traced']) keys.push(`badge.${b}.title`,`badge.${b}.detail`);
  for(const l of UI_LANGS) for(const k of keys) assert.ok(k in STRINGS[l],`${l} lacks ${k}`)});
test('store error codes are all real keys',()=>{
  const codes=[...read('../src/progress/store.js').matchAll(/code: '([\w.]+)'/g)].map(m=>m[1]);assert.ok(codes.length>=7);
  for(const c of codes) assert.ok(c in STRINGS.en,c)});
test('no translated string is just a copy of the English text',()=>{
  for(const l of UI_LANGS.filter(x=>x!=='en')) for(const [k,v] of Object.entries(STRINGS[l])) assert.notEqual(v,STRINGS.en[k],`${l} ${k} is still English`)});
test('review file: te, hi, ar are draft until a named reviewer and date are recorded',()=>{
  for(const l of ['te','hi','ar']){const r=review[l];assert.ok(['draft','native-reviewed'].includes(r.status));
    if(r.status==='native-reviewed') assert.ok(r.reviewer&&/^\d{4}-\d{2}-\d{2}$/.test(r.reviewedOn),`${l}: reviewed needs a reviewer and date`);
    else assert.ok(r.reviewer===null&&r.reviewedOn===null,`${l}: a draft must not name a reviewer`)}});
test('the review checklist exists and covers every language',()=>{
  const d=read('../docs/I18N_REVIEW.md');for(const l of ['Telugu','Hindi','Arabic']) assert.match(d,new RegExp(l))});

const content=c=>JSON.parse(read(`../content/${c}.json`));
test('every letter group and language note has a key in every interface language, and English matches the content files',()=>{
  for(const c of ['en','te','hi','ar']){const j=content(c);
    assert.equal(STRINGS.en['langnote.'+c],`${j.name}: ${j.scriptNote}. ${j.note||''}`.trim(),'English note drifted from content/'+c+'.json');
    j.groups.forEach((g,i)=>assert.equal(STRINGS.en[`group.${c}.${i}`],g.title,`English title drifted: ${c} group ${i}`));
    for(const l of UI_LANGS){assert.ok('langnote.'+c in STRINGS[l],`${l} lacks langnote.${c}`);j.groups.forEach((g,i)=>assert.ok(`group.${c}.${i}` in STRINGS[l],`${l} lacks group.${c}.${i}`))}}});

test('example words: shipped files validate, and every one is still marked as an unreviewed draft',()=>{
  for(const c of ['en','te','hi','ar']){const w=JSON.parse(read(`../content/words/${c}.json`));
    assert.deepEqual(validateWords(content(c),w),[]);assert.ok(Object.keys(w.words).length>=24,c);
    assert.equal(w.status,'draft','update this test only when a named teacher has reviewed '+c)}});
test('words gate rejects a wrong first letter, unknown characters and an unnamed review',()=>{
  const l=content('en'),f=o=>({language:'en',status:'draft',reviewer:null,reviewedOn:null,words:{A:{word:'Apple'}},...o});
  assert.deepEqual(validateWords(l,f()),[]);
  assert.ok(validateWords(l,f({words:{A:{word:'Ball'}}})).length);assert.ok(validateWords(l,f({words:{'అ':{word:'అమ్మ'}}})).length);
  assert.ok(validateWords(l,f({status:'educator-reviewed'})).length);assert.ok(validateWords(l,f({reviewer:'Someone'})).length)});
