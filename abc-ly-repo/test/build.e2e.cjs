// Word building as a touch child meets it, in every shipped language. Chromium only (not WKWebView).
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
for(const [world,tag,dir] of [['English','en','ltr'],['తెలుగు','te','ltr'],['हिन्दी','hi','ltr'],['العربية','ar','rtl']]){
  const ctx=await b.newContext({viewport:{width:375,height:667},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');
  const next=()=>pg.tap('#setup [type=submit]');for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').tap();await next();await pg.locator('.world-card',{hasText:world}).tap();await next();await pg.waitForSelector('.tile');
  await pg.evaluate(()=>{location.hash='#play'});await pg.waitForSelector('.games');
  ok(`${tag}: the games list offers Word building`,(await pg.locator('.game-build').count())===1);
  await pg.tap('.game-build [data-act=game]');await pg.waitForSelector('[data-act=btile]');
  ok(`${tag}: letters sit in a ${dir} group and the word area is labelled`,await pg.evaluate(d=>document.querySelector('.opts').dir===d&&!!document.querySelector('[role=group][aria-label]'),dir));
  const info=await pg.evaluate(async()=>{const {app}=await import('/web/js/core.js');const q=app.ui.game.q;return {parts:q.parts,word:q.word}});
  // a wrong tile first (if the word has a different letter): gentle message, nothing placed
  const wrong=await pg.evaluate(async()=>{const {app}=await import('/web/js/core.js');const q=app.ui.game.q;const t=q.tiles.find(t=>t.c!==q.parts[0]);return t?t.id:-1});
  if(wrong>=0){await pg.tap(`[data-act=btile][data-i="${wrong}"]`);ok(`${tag}: a wrong letter shows a gentle message and places nothing`,(await pg.locator('.filled').count())===0&&(await pg.textContent('.feedback')).trim().length>0);}
  // undo is disabled when nothing is placed
  ok(`${tag}: Take back is disabled with nothing placed`,await pg.locator('[data-act=bundo]').isDisabled());
  for(let k=0;k<info.parts.length;k++){
    const id=await pg.evaluate(async()=>{const {app}=await import('/web/js/core.js');const q=app.ui.game.q;return q.tiles.find(t=>t.c===q.parts[q.placed.length]&&!q.placed.includes(t.id)).id});
    await pg.tap(`[data-act=btile][data-i="${id}"]`);
    if(k===0&&info.parts.length>1){ok(`${tag}: the first placed letter is shown and Take back becomes available`,(await pg.locator('.filled').count())===1&&!(await pg.locator('[data-act=bundo]').isDisabled()));}
  }
  ok(`${tag}: finishing shows the built word, a status message and a Next button`,(await pg.textContent('.feedback')).includes(info.word)&&(await pg.locator('[data-act=again]').count())===1,await pg.textContent('.feedback'));
  ok(`${tag}: the score caption counts one game`,/1/.test(await pg.textContent('.caption')));
  await pg.tap('[data-act=again]');await pg.waitForSelector('[data-act=btile]');
  ok(`${tag}: the next word starts fresh and differs`,(await pg.locator('.filled').count())===0&&await pg.evaluate(async(w)=>{const {app}=await import('/web/js/core.js');return app.ui.game.q.word!==w},info.word));
  ok(`${tag}: no sideways scroll at 375px`,await pg.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await ctx.close();
}
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e build: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
