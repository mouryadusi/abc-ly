// Completion, advance, points and scrolling as a touch-screen child would meet them. Chromium only (not WKWebView).
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:375,height:667},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');
const next=()=>pg.tap('#setup [type=submit]');for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').tap();await next();await pg.locator('.world-card',{hasText:'English'}).tap();await next();await pg.waitForSelector('.tile');
const open=(c,stage=0)=>pg.evaluate(async([c,s])=>{(await import('/web/js/screens/lesson.js')).openLetter(c,s)},[c,stage]);
const chars=await pg.evaluate(()=>[...document.querySelectorAll('.tile')].map(t=>t.dataset.c));
// first letter: Back is disabled instead of wrapping to the last letter
await open(chars[0]);await pg.waitForSelector('.glyph-card');
ok('on the first letter the Back button is disabled (no silent wrap to the last letter)',await pg.locator('.step-nav [data-act=prev]').isDisabled());
// the last letter: Next shows the finish screen, not letter one
await open(chars.at(-1));await pg.waitForSelector('.glyph-card');
await pg.tap('.step-nav [data-act=next]');await pg.waitForSelector('.finish');
ok('after the last letter the alphabet finish screen appears',/finished/i.test(await pg.textContent('h1')),await pg.textContent('h1'));
ok('the finish screen offers a restart, a game and home',await pg.locator('.finish [data-act=finishagain]').count()===1&&await pg.locator('.finish [data-go=play]').count()===1&&await pg.locator('.finish [data-go=home]').count()===1);
await pg.tap('[data-act=finishagain]');await pg.waitForSelector('.glyph-card');
ok('Start again opens the first letter',(await pg.textContent('.glyph'))===chars[0],await pg.textContent('.glyph'));
// middle letters still advance one at a time
await pg.tap('.step-nav [data-act=next]');await pg.waitForFunction(c=>document.querySelector('.glyph')?.textContent!==c,chars[0]);
ok('Next moves to the following letter',(await pg.textContent('.glyph'))===chars[1]);
// scrolling: the trace screen is taller than the phone, and a swipe that starts beside the writing square scrolls the page
await open(chars[0],1);await pg.waitForSelector('.writing canvas');
const tall=await pg.evaluate(()=>document.scrollingElement.scrollHeight>innerHeight);
const cdp=await ctx.newCDPSession(pg);
const swipe=async(x,y0,y1)=>{await pg.evaluate(()=>scrollTo(0,0));await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:y0}]});for(let i=1;i<=10;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y0+(y1-y0)*i/10}]});await pg.waitForTimeout(16)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(250);return pg.evaluate(()=>scrollY)};
const box=await pg.locator('.writing').boundingBox();
ok('the writing square leaves a gutter so the page can still be swiped',box.x>=12&&box.x+box.width<=375-12,box);
const y1=await swipe(6,500,200);ok('a swipe up in the gutter beside the writing square scrolls the page',!tall||y1>0,{tall,y1});
const below=Math.min(box.y+box.height+24,640),y2=await swipe(187,below,Math.max(below-300,5));ok('a swipe up that starts on the controls below the writing square scrolls the page',!tall||y2>0,{tall,y2});
// points: a first-try correct answer in a game adds a practice win and never changes stars
await pg.evaluate(()=>{location.hash='#play'});await pg.waitForSelector('.games');
const starsBefore=await pg.textContent('.starpill b');
await pg.tap('[data-act=game][data-g=missing]');await pg.waitForSelector('.opts');
const ans=await pg.evaluate(()=>window.__t?.game?.().q.ans);
if(ans){
 const wrong=await pg.evaluate(()=>window.__t.game().q.opts.find(o=>o!==window.__t.game().q.ans));
 await pg.evaluate(()=>scrollTo(0,document.scrollingElement.scrollHeight));const sy=await pg.evaluate(()=>scrollY);
 await pg.evaluate(o=>document.querySelector(`.opt[data-o="${o}"]`).click(),wrong);await pg.waitForSelector('.feedback:not(:empty)');
 const after=await pg.evaluate(()=>({y:scrollY,focus:document.activeElement?.className||''}));
 ok('answering inside a game keeps the scroll position (no jump to the top)',sy===0||Math.abs(after.y-sy)<4,{sy,after});
 ok('after an answer focus moves to the result line, so it is read out and the child keeps their place',/feedback/.test(after.focus),after);
 await pg.locator(`.opt[data-o="${ans}"]`).tap();await pg.waitForSelector('.feedback.ok');
 ok('a correct answer after a miss is not a practice win',/Practice wins: 0/.test(await pg.textContent('.caption')),await pg.textContent('.caption'));
 await pg.tap('[data-act=again]');await pg.waitForSelector('.opts:not(:has(.opt:disabled))');
 const ans2=await pg.evaluate(()=>window.__t.game().q.ans);await pg.locator(`.opt[data-o="${ans2}"]`).tap();await pg.waitForSelector('.feedback.ok');
 ok('a first-try correct answer shows a practice win',/Practice wins: 1/.test(await pg.textContent('.caption')),await pg.textContent('.caption'));
 ok('practice wins never add stars (stars are for writing)',(await pg.textContent('.starpill b'))===starsBefore);}
else ok('test hook window.__t is available',false);
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e flow: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
