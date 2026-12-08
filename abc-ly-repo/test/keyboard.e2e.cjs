// Writing without a touch screen: the keyboard pen, its announcements, focus and reachability. Chromium only (not VoiceOver / TalkBack / Switch Control).
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:820,height:1100},serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');const next=()=>pg.click('#setup [type=submit]');
for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').click();await next();await pg.locator('.world-card',{hasText:'English'}).click();await next();await pg.waitForSelector('.tile');
await pg.evaluate(async()=>{(await import('/web/js/screens/lesson.js')).openLetter('A',1)});await pg.waitForSelector('#ink');
ok('the writing pad is a named, described control with keyboard instructions',await pg.evaluate(()=>{const e=document.querySelector('#ink');return e.tabIndex===0&&!!e.getAttribute('aria-label')&&!!document.getElementById(e.getAttribute('aria-describedby'))?.textContent.includes('Space')}));
let reached=false;for(let i=0;i<60&&!reached;i++){await pg.keyboard.press('Tab');reached=await pg.evaluate(()=>document.activeElement?.id==='ink')}
ok('Tab reaches the writing pad',reached);
const inkPixels=()=>pg.evaluate(()=>{const c=document.querySelector('#ink'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)n++;return n});
ok('the pad starts empty',(await inkPixels())===0);
await pg.keyboard.press('ArrowRight');ok('moving the pen shows a pen cursor',await pg.evaluate(()=>!document.querySelector('.pen-cursor').hidden));
ok('moving with the pen up draws nothing',(await inkPixels())===0);
await pg.keyboard.press('Space');ok('Space lowers the pen and announces it',(await pg.textContent('#penLive'))==='Pen down',await pg.textContent('#penLive'));
for(let i=0;i<8;i++)await pg.keyboard.press('ArrowDown');for(let i=0;i<8;i++)await pg.keyboard.press('ArrowRight');
ok('moving with the pen down draws ink',(await inkPixels())>200);
await pg.keyboard.press('Space');ok('Space lifts the pen and announces it',(await pg.textContent('#penLive'))==='Pen up',await pg.textContent('#penLive'));
const before=await inkPixels();await pg.keyboard.press('ArrowLeft');ok('after lifting, moving draws nothing more',(await inkPixels())===before);
await pg.keyboard.press('Shift+ArrowUp');
await pg.keyboard.press('Enter');await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Escape');
ok('Escape lifts the pen and announces it',(await pg.textContent('#penLive'))==='Pen up');
for(let i=0;i<60;i++)await pg.keyboard.press('ArrowLeft');
ok('the pen stops at the edge of the pad',await pg.evaluate(()=>parseFloat(document.querySelector('.pen-cursor').style.left)>=0));
await pg.click('[data-act=undo]');await pg.click('[data-act=undo]');ok('Undo removes keyboard strokes like any other stroke',(await inkPixels())===0);
await pg.click('[data-act=check]');ok('Check on an empty pad asks to draw first (no crash, announced in the status line)',(await pg.textContent('#fb')).length>5);
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e keyboard: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
