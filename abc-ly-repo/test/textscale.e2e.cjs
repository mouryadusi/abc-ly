// Large text: every main screen at 200% and 300% text size on a 360px phone, English and Arabic. Nothing may scroll sideways
// or be cut off; buttons must stay inside the screen and show their whole label. Chromium emulation of a user's text-size setting, not Dynamic Type on a device.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,500):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
for(const [world,first,tag] of [['English','A','en'],['العربية','ب','ar']]){
  const ctx=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');
  const audit=async name=>{
    for(const pct of [200,300]){
      await pg.evaluate(p=>{document.documentElement.style.fontSize=p+'%'},pct);await pg.waitForTimeout(80);
      const r=await pg.evaluate(()=>{const W=document.documentElement.clientWidth,bad=[];
        for(const e of document.querySelectorAll('button,a.btn,.btn,input,select,.tile,[data-go],[data-act]')){const b=e.getBoundingClientRect();if(!b.width||getComputedStyle(e).visibility==='hidden')continue;
          if(b.left<-1||b.right>W+1)bad.push('offscreen:'+(e.textContent||e.className).trim().slice(0,24));
          if(e.matches('button,.btn')&&e.scrollWidth>e.clientWidth+2)bad.push('clipped:'+(e.textContent||'').trim().slice(0,24));}
        return {over:document.documentElement.scrollWidth>W+1,sw:document.documentElement.scrollWidth,W,bad}});
      ok(`${tag} ${name} at ${pct}%: no sideways scroll, no off-screen or clipped controls`,!r.over&&r.bad.length===0,r);
    }
    await pg.evaluate(()=>{document.documentElement.style.fontSize=''});
  };
  await audit('welcome');
  const next=()=>pg.click('#setup [type=submit]');
  for(let i=0;i<4&&!(await pg.locator('#nm').count());i++){await next()}
  await audit('name step');await pg.fill('#nm','Mira');await next();await audit('age step');await pg.locator('.choice:has(input[value="5-6"])').click();await next();await audit('language step');
  await pg.locator('.world-card',{hasText:world}).click();await next();await pg.waitForSelector('.tile');await audit('home');
  await pg.evaluate(async c=>{(await import('/web/js/screens/lesson.js')).openLetter(c,0)},first);await pg.waitForSelector('.glyph-card');await audit('letter');
  await pg.evaluate(async c=>{(await import('/web/js/screens/lesson.js')).openLetter(c,1)},first);await pg.waitForSelector('#ink');await audit('trace');
  await pg.evaluate(()=>{location.hash='#play'});await pg.waitForSelector('.games');await audit('games list');
  await pg.click('[data-act=game][data-g=missing]');await pg.waitForSelector('.opts');await audit('missing letter');
  await pg.evaluate(()=>{location.hash='#rewards'});await pg.waitForTimeout(200);await audit('rewards');
  await pg.evaluate(()=>{location.hash='#gate'});await pg.waitForTimeout(250);await audit('grown-ups gate');
  await ctx.close();
}
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e textscale: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
