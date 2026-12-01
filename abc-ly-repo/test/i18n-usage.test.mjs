import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {STRINGS,UI_LANGS} from '../src/i18n/strings.js';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const review=JSON.parse(read('../src/i18n/review.json'));
test('every T(\'key\') used in the app exists in the English table',()=>{
  const src=read('../web/js/app.js'),used=new Set([...src.matchAll(/\bT\(\s*'([\w.-]+)'/g)].map(m=>m[1]));
  assert.ok(used.size>80,'expected to find the app\'s string keys, found '+used.size);
  const dynamic=[...used].filter(k=>k.endsWith('.')).sort();
  assert.deepEqual(dynamic,['instr.','langname.','stage.','theme.'],'a new dynamic key family needs a test below');
  for(const k of used) if(!k.endsWith('.')) assert.ok(k in STRINGS.en,'missing in English: '+k)});
test('dynamic key families all exist: stages, instructions, themes, badges, language names, store errors',()=>{
  const keys=[...['discover','trace','guided','memory'].map(x=>'stage.'+x),...[1,2,3].map(x=>'instr.'+x),...['system','light','dark'].map(x=>'theme.'+x),
    ...['en','te','hi','ar'].map(x=>'langname.'+x),...['err.name.empty','err.name.long','err.name.symbols','err.age','err.lang','err.max','err.dupe']];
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
