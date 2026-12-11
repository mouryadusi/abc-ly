// The Device check in the grown-ups area, exercised with a real touch swipe (raw CDP touch events) in Chromium. It proves the check logic and UI work;
// it says nothing about WKWebView. The same screen is what you run on a real iPhone/iPad.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,300):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');const next=()=>pg.tap('#setup [type=submit]');
for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').tap();await next();await next();await pg.waitForSelector('.tile');
await pg.tap('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');const m=(await pg.textContent('label[for=ga]')).match(/(\d+) \+ (\d+)/);await pg.fill('#ga',String(+m[1]+ +m[2]));await pg.tap('#gateForm [type=submit]');await pg.waitForSelector('#p-device');
ok('the Device check section is in the parent area and listed in the section jump bar',(await pg.locator('.jump-btn[data-to=p-device]').count())===1);
await pg.locator('#p-device').scrollIntoViewIfNeeded();
ok('before it starts, only the intro and a Start button show (no report)',(await pg.locator('#p-device [data-act=dcrun]').count())===1&&(await pg.locator('.dc-list').count())===0);
await pg.tap('[data-act=dcrun]');await pg.waitForSelector('.dc-list');
const lines=await pg.$$eval('.dc-list li',l=>l.map(e=>e.className+'|'+e.textContent));
ok('automatic checks report touch, scrolling and viewport facts, with no failures',lines.some(l=>/Touch input is available/.test(l))&&lines.some(l=>/blocks vertical scrolling/.test(l))&&!lines.some(l=>l.startsWith('dc-fail')),lines);
ok('the swipe, page and tap checks start as pending',lines.filter(l=>l.startsWith('dc-pending')).length===3,lines.filter(l=>l.startsWith('dc-pending')).length);
const cdp=await ctx.newCDPSession(pg);
const swipe=async(x,y1,y2)=>{const pt=(t,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y}]});await pt('touchStart',y1);for(let i=1;i<=12;i++){await pt('touchMove',y1+(y2-y1)*i/12);await new Promise(r=>setTimeout(r,16))}await pt('touchEnd',y2)};
await pg.locator('.dc-box').scrollIntoViewIfNeeded();const bb=await pg.locator('.dc-box').boundingBox();
await swipe(bb.x+bb.width/2,bb.y+bb.height-12,bb.y+12);await pg.waitForTimeout(300);
ok('a real touch swipe inside the box is detected',(await pg.$$eval('.dc-list li',l=>l.some(e=>/Swiping inside the box scrolled it/.test(e.textContent)))));
const before=await pg.evaluate(()=>scrollY);
await swipe(30,700,180);await pg.waitForTimeout(400);
ok('a real touch swipe on the page scrolls the page and is detected',(await pg.evaluate(()=>scrollY))>before&&(await pg.$$eval('.dc-list li',l=>l.some(e=>/Swiping the page scrolled it/.test(e.textContent)))),await pg.evaluate(()=>scrollY)-before);
for(let i=0;i<3;i++)await pg.tap('[data-act=dctap]');
ok('three taps are counted and announced',/3/.test(await pg.textContent('#p-device .caption[role=status]'))&&(await pg.$$eval('.dc-list li',l=>l.some(e=>/registered 3 taps/.test(e.textContent)))));
ok('with every gesture done the overall verdict is PASS or WARN (never pending or fail) in Chromium',/^(PASS|WARN)$/.test((await pg.$$eval('#p-device p.caption',e=>e.map(x=>x.textContent.trim()))).pop()),await pg.$$eval('#p-device p.caption',e=>e.map(x=>x.textContent)));
await pg.tap('[data-act=dcreport]');await pg.waitForSelector('.dc-report');
ok('the plain-text report lists one tagged line per check and is selectable',/\[PASS\]/.test(await pg.textContent('.dc-report'))&&(await pg.getAttribute('.dc-report','data-selectable'))!==null);
ok('nothing from the check is written to storage',await pg.evaluate(()=>!Object.keys(localStorage).some(k=>/device|dc/i.test(k))&&!JSON.stringify(localStorage).includes('Touch input')));
await pg.evaluate(()=>{location.hash='#home'});await pg.waitForSelector('.tile');await pg.tap('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');
ok('leaving the grown-ups area forgets the check',await pg.evaluate(async()=>(await import('/web/js/core.js')).app.ui.dc===null));
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e devicecheck: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
