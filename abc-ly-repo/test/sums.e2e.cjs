// Add and take away as a touch child meets it, in every shipped language, plus large text. Chromium only (not WKWebView).
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
for(const [world,tag] of [['English','en'],['తెలుగు','te'],['हिन्दी','hi'],['العربية','ar']]){
  const ctx=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');
  const next=()=>pg.tap('#setup [type=submit]');for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').tap();await next();await pg.locator('.world-card',{hasText:world}).tap();await next();await pg.waitForSelector('.tile');
  await pg.evaluate(()=>{location.hash='#play'});await pg.waitForSelector('.games');
  ok(`${tag}: the games list offers Add and take away`,(await pg.locator('.game-sums').count())===1);
  await pg.tap('.game-sums [data-act=game]');await pg.waitForSelector('.sum-eq');
  const q=await pg.evaluate(async()=>{const {app}=await import('/web/js/core.js');const q=app.ui.game.q;return {a:q.a,b:q.b,op:q.op,ans:q.ans,opts:q.opts}});
  ok(`${tag}: the equation is shown left-to-right with its numbers and a labelled role`,await pg.evaluate(()=>{const e=document.querySelector('.sum-eq');return e.dir==='ltr'&&e.getAttribute('role')==='img'&&/\?/.test(e.getAttribute('aria-label'))}));
  ok(`${tag}: age 5-6 stays within 10 and the answer matches the operation`,q.ans===(q.op==='+'?q.a+q.b:q.a-q.b)&&q.ans>=0&&q.ans<=10);
  ok(`${tag}: four different number buttons including the answer`,(await pg.locator('.opt').count())===4&&q.opts.includes(q.ans));
  const wrong=q.opts.find(o=>o!==q.ans);await pg.tap(`.opt[data-o="${wrong}"]`);
  ok(`${tag}: a wrong number gives a gentle message and the game continues`,(await pg.textContent('.feedback')).trim().length>0&&(await pg.locator('[data-act=again]').count())===0);
  await pg.tap(`.opt[data-o="${q.ans}"]`);
  ok(`${tag}: the right number finishes, shows the answer in the equation and locks the buttons`,(await pg.locator('.feedback.ok').count())===1&&(await pg.textContent('.sum-eq')).includes(String(q.ans))&&(await pg.locator('.opt:not([disabled])').count())===0);
  for(const pct of [200,300]){await pg.evaluate(p=>{document.documentElement.style.fontSize=p+'%'},pct);await pg.waitForTimeout(80);
    ok(`${tag}: sums screen at ${pct}% text has no sideways scroll`,await pg.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}
  await pg.evaluate(()=>{document.documentElement.style.fontSize=''});
  await pg.tap('[data-act=again]');await pg.waitForSelector('.sum-eq');
  ok(`${tag}: the next question starts fresh`,(await pg.locator('.feedback.ok').count())===0);
  await ctx.close();
}
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e sums: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
