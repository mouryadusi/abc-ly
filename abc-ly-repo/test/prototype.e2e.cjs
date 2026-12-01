const path=require('path');
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n)};
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:820,height:1100},hasTouch:true});
const errs=[];const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await pg.addInitScript(()=>{if(!localStorage.getItem('abcly:v1')&&!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');
 localStorage.setItem('abcly:v1',JSON.stringify({te:{"అ":{seen:1,tp:1,gp:1,i:1,tried:2},"ఆ":{seen:1,tp:0,gp:0,i:0,tried:0}}}))}});
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);
await pg.goto(srv.url+'/web/prototype.html');
ok('v1 progress seeds a due revision card (1 letter: tried>0)',(await pg.textContent('#rev')).includes('1 letter is ready'));
await pg.click('#revGo');
ok('revision opens From-memory stage',await pg.locator('.chip[data-s="3"]').getAttribute('aria-pressed')==='true');
const bx=await pg.locator('#ink').boundingBox();
await pg.mouse.move(bx.x+bx.width*.3,bx.y+bx.height*.3);await pg.mouse.down();await pg.mouse.move(bx.x+bx.width*.6,bx.y+bx.height*.7,{steps:8});await pg.mouse.up();
await pg.click('#check');await pg.click('#yes');
const st=await pg.evaluate(()=>JSON.parse(localStorage.getItem('abcly:v1')).te["అ"]);
ok('self-confirmed write grades box up and schedules a future due date (b=1, due>today)',st.b===1&&st.due>Math.floor(Date.now()/864e5)&&st.i===2);
await pg.click('#back');
ok('letter no longer due after pass',(await pg.textContent('#rev')).includes('Nothing due'));
// gate
await pg.click('#tParent');
ok('parent tab shows gate first',await pg.locator('#gate').isVisible()&&!(await pg.locator('#parent').isVisible()));
const q=(await pg.textContent('#gq')).match(/(\d+) \+ (\d+)/);
await pg.fill('#ga','1');await pg.click('#gb');
ok('wrong answer keeps gate closed',await pg.locator('#gate').isVisible());
const q2=(await pg.textContent('#gq')).match(/(\d+) \+ (\d+)/);
await pg.fill('#ga',String(+q2[1]+ +q2[2]));await pg.click('#gb');
ok('right answer opens parent view',await pg.locator('#parent').isVisible());
await pg.click('#tPlay');await pg.click('#tParent');
ok('leaving parent area re-locks gate',await pg.locator('#gate').isVisible());
// game: 40 puzzles across all languages
let bad=0;
for(const l of ['te','hi','en','ar']){await pg.click('#tLearn');await pg.click(`[data-l="${l}"]`);await pg.click('#tPlay');
 for(let i=0;i<10;i++){const r=await pg.evaluate(()=>{const n=__t.pz.run.length;const exp=__t.pz.opts.filter(o=>o===__t.pz.ans).length;
  return{n,exp,uniq:new Set(__t.pz.opts).size===__t.pz.opts.length,len:__t.pz.opts.length,ansInRun:__t.pz.run[__t.pz.hole]===__t.pz.ans,distNotInRun:__t.pz.opts.filter(o=>o!==__t.pz.ans).every(o=>!__t.pz.run.includes(o)),dir:document.querySelector('#pSeq').dir}});
  if(!(r.n===5&&r.exp===1&&r.uniq&&r.len===4&&r.ansInRun&&r.distNotInRun))bad++;
  await pg.click('#pNext')}}
ok('40 generated puzzles valid (5-letter run, 1 correct, 4 unique options, distractors never fit)',bad===0);
await pg.click('#tLearn');await pg.click('[data-l="ar"]');await pg.click('#tPlay');
ok('Arabic puzzle renders right-to-left',await pg.locator('#pSeq').getAttribute('dir')==='rtl');
await pg.evaluate(()=>{__t.pz.miss=0});
await pg.click(`#pOpts [data-o="${await pg.evaluate(()=>__t.pz.ans)}"]`);
ok('correct tap reveals answer and scores 1/1',(await pg.textContent('#pScore')).includes('1 of 1'));
ok('no page errors',errs.length===0);if(errs.length)console.log(errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();srv.server.close();process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
