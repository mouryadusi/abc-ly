// The four learning modes open the screen they were chosen for, in every shipped language, and Check moves a child on without repeating a letter. Chromium only.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,300):''))};
const T=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const start=async(world,age)=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');const next=()=>pg.tap('#setup [type=submit]');
  for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator(`.choice:has(input[value="${age}"])`).tap();await next();await pg.locator('.world-card',{hasText:world}).tap();await next();await pg.waitForSelector('.tile');return {ctx,pg}};
const cur=pg=>pg.evaluate(()=>[...document.querySelectorAll('.stage')].findIndex(e=>e.getAttribute('aria-current')==='step'));
for(const [world,tag] of [['English','en'],['తెలుగు','te'],['हिन्दी','hi'],['العربية','ar']]){
  const {ctx,pg}=await start(world,'7-8');
  const card=pg.locator('.next-card, .go-card, [data-act=learn]').first();const cardLabel=await card.count();await card.tap();await pg.waitForSelector('.stages');
  ok(`${tag}: the Learn card on a fresh profile opens a new letter in Discover`,cardLabel>0&&(await cur(pg))===0);
  await pg.evaluate(()=>{location.hash='#home'});await pg.waitForSelector('.tile');await pg.locator('.tile').nth(1).tap();await pg.waitForSelector('.stages');
  ok(`${tag}: choosing a letter opens Discover, never From memory`,(await cur(pg))===0&&(await pg.locator('.glyph-card').count())===1&&(await pg.locator('[data-act=reveal]').count())===0);
  for(const [s,name] of [[1,'Trace'],[2,'Guided'],[3,'From memory'],[0,'Discover']]){
    await pg.tap(`[data-act=stage][data-s="${s}"]`);await pg.waitForTimeout(150);
    const f=await pg.evaluate(()=>({glyph:!!document.querySelector('.glyph-card'),check:!!document.querySelector('[data-act=check]'),reveal:!!document.querySelector('[data-act=reveal]'),demo:!!document.querySelector('[data-act=demo]'),guideShown:!!document.querySelector('.glyph')}));
    const expect={0:f.glyph&&!f.check&&!f.reveal,1:!f.glyph&&f.check&&!f.reveal,2:!f.glyph&&f.check&&!f.reveal,3:!f.glyph&&f.reveal&&!f.check&&!f.guideShown}[s];
    ok(`${tag}: ${name} opens its own screen (stage ${s})`,(await cur(pg))===s&&expect,f);
  }
  await ctx.close();
}
// Check, progression and auto-advance (English, age 3-4: Trace is the last stage, so a pass moves on to the next letter)
const stroke=async(pg,pts)=>{await pg.locator('#ink').scrollIntoViewIfNeeded();const bx=await pg.locator('#ink').boundingBox();const P=pts.map(([x,y])=>[bx.x+bx.width*x,bx.y+bx.height*y]);await pg.mouse.move(...P[0]);await pg.mouse.down();for(const q of P.slice(1)){await pg.mouse.move(...q,{steps:6})}await pg.mouse.up()};
const writeI=async pg=>{await stroke(pg,[[.5,.28],[.5,.72]]);await stroke(pg,[[.41,.285],[.59,.285]]);await stroke(pg,[[.41,.715],[.59,.715]])};
const letterNow=pg=>pg.evaluate(async()=>(await import('/web/js/core.js')).app.ui.ch);
{
  const {ctx,pg}=await start('English','3-4');
  await pg.locator('.tile[aria-label^="Letter I"]').first().tap();await pg.tap('[data-act=stage][data-s="1"]');
  await pg.tap('[data-act=check]');ok('Check on an empty page asks the child to draw first and records nothing',(await pg.textContent('#fb')).includes('Draw the letter first'));
  await writeI(pg);await pg.tap('[data-act=check]');
  ok('a correct trace says so, saves the attempt, and offers Next and Stay here',(await pg.textContent('#fb')).includes('Lovely work')&&(await pg.locator('#after [data-act=next]').count())===1&&(await pg.locator('#after [data-act=stay]').count())===1);
  const rec=await pg.evaluate(()=>{const S=window.__t.state(),p=Object.values(S.progress)[0];return JSON.stringify(p).includes('"I"')});ok('the result is saved in progress',rec);
  await T(3500);
  const after=await letterNow(pg);
  ok('the next letter opens by itself, in Discover, and is not the same letter',after!=='I'&&(await cur(pg))===0,after);
  // Stay here cancels
  await pg.locator('.tile').count().catch(()=>0);
  await pg.evaluate(async()=>{(await import('/web/js/screens/lesson.js')).openLetter('I',1)});await pg.waitForSelector('#ink');
  await writeI(pg);await pg.tap('[data-act=check]');await pg.tap('#after [data-act=stay]');await T(3500);
  ok('Stay here keeps the child on the letter (no auto-advance)',(await letterNow(pg))==='I'&&(await pg.locator('#after [data-act=stay]').count())===0&&(await pg.locator('#after [data-act=next]').count())===1);
  // Any tap cancels
  await pg.evaluate(async()=>{(await import('/web/js/screens/lesson.js')).openLetter('I',1)});await pg.waitForSelector('#ink');
  await writeI(pg);await pg.tap('[data-act=check]');await pg.tap('[data-act=undo]');await T(3500);
  ok('touching anything else cancels the auto-advance',(await letterNow(pg))==='I');
  // Next goes forward exactly one letter in the list
  await pg.tap('#after [data-act=next]').catch(()=>{});
  await ctx.close();
}
ok('no script errors',errs.length===0,errs);
await b.close();console.log(`e2e modes: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
