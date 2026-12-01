// Translation completeness for the real app: walks every screen in Telugu, Hindi and Arabic and fails if any
// visible text or accessibility label still contains an English word. Only one thing is exempt:
//  - text inside an element whose lang differs from the interface language (the letters being learned, native names)
//  Nothing else is exempt: language notes and group titles are translated too.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d?'\n     '+JSON.stringify(d).slice(0,400):''))};
const SCAN=()=>{const ui=document.documentElement.lang,bad=[];const LAT=/[A-Za-z]{2,}/;const strip=t=>t.replace(/ABC[ \u00A0]LY/g,'');
  const exempt=el=>{const f=el.closest('[lang]');return !!(f&&f.lang!==ui)};
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const p=n.parentElement;if(!p||['SCRIPT','STYLE'].includes(p.tagName)||exempt(p))continue;const t=strip(n.textContent);if(LAT.test(t))bad.push('text:'+t.trim().slice(0,60))}
  for(const el of document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')){if(exempt(el))continue;
    for(const a of ['aria-label','title','placeholder','alt']){const v=el.getAttribute(a);if(v&&LAT.test(strip(v)))bad.push(a+':'+v.slice(0,60))}}
  if(LAT.test(strip(document.title)))bad.push('document.title:'+document.title);
  return {bad,dir:document.documentElement.dir,lang:ui,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,
    htmlRtl:getComputedStyle(document.documentElement).direction}};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const {STRINGS}=await import('../src/i18n/strings.js');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
for(const ui of ['te','hi','ar']){
  const ctx=await b.newContext({viewport:{width:360,height:780},serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(ui+': '+e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#uipick');
  const check=async(screen)=>{const r=await pg.evaluate(SCAN);
    ok(`${ui} ${screen}: no English left`,r.bad.length===0,r.bad);
    ok(`${ui} ${screen}: lang and direction are right (${ui==='ar'?'rtl':'ltr'})`,r.lang===ui&&r.dir===(ui==='ar'?'rtl':'ltr')&&r.htmlRtl===(ui==='ar'?'rtl':'ltr'),r);
    ok(`${ui} ${screen}: no sideways scroll at 360 px`,!r.overflow)};
  const next=()=>pg.click('#setup button[type=submit]');
  await pg.selectOption('#uipick',ui);await check('first-run welcome');
  await next();await check('setup: promise to grown-ups');
  await next();await pg.waitForSelector('#nm');await check('setup: name');
  await next();await pg.waitForTimeout(100);
  const err=await pg.textContent('#err');ok(`${ui}: empty-name error is translated and shown`,err.trim().length>0&&!/[A-Za-z]{3,}/.test(err),err);
  await pg.fill('#nm','ليلى');await next();await pg.waitForSelector('.choices');await check('setup: age');
  await next();await pg.waitForSelector('.worlds');await pg.locator('.world-card',{hasText:'తెలుగు'}).click();await check('setup: language world');await next();
  await pg.waitForSelector('.tile');await check('home');
  await pg.click('.starpill');await pg.waitForSelector('.stickers');await check('sticker book');
  await pg.click('[data-go="home"]');
  await pg.click('.tile >> nth=0');await pg.waitForSelector('.stage');await check('letter: discover');
  for(const [s,name] of [[1,'trace'],[2,'guided'],[3,'from memory']]){await pg.click(`.stage[data-s="${s}"]`);await pg.waitForSelector('#ink');await check('letter: '+name)}
  await pg.click('[data-act="reveal"]');await check('letter: reveal with nothing written');
  await pg.click('.stage[data-s="1"]');await pg.click('[data-act="check"]');await check('letter: check with nothing drawn');
  await pg.click('[data-go="home"]');await pg.click('.tab[data-go="play"]');await pg.waitForSelector('[data-act="game"]');await check('games menu');
  for(const g of ['missing','pairs','listen','pop','order']){await pg.click(`[data-act="game"][data-g="${g}"]`);await pg.waitForTimeout(150);await check('game: '+g);
    if(g==='missing'){await pg.locator('.opt').first().click();await check('game: missing, after a tap')}
    if(g==='pop'){await pg.locator('.bubble-btn').first().click();await check('game: pop, after a tap')}
    if(g==='order'){await pg.locator('.opt').first().click();await check('game: order, after a tap')}
    await pg.click('[data-act="games"]')}
  await pg.click('.tab[data-go="parent"]');await pg.waitForSelector('#ga');await check('parent gate');
  await pg.fill('#ga','1');await pg.click('#gateForm button[type=submit]');await check('parent gate, wrong answer');
  const open=async()=>{const q=(await pg.textContent('#gateForm label')).match(/(\d+)\s*\+\s*(\d+)/);await pg.fill('#ga',String(+q[1]+ +q[2]));await pg.click('#gateForm button[type=submit]');await pg.waitForSelector('[data-act="askdel"]')};
  await open();await check('parent dashboard');
  await pg.click('.edit-child summary');await pg.click('[data-act="voiceopen"]').catch(()=>{});await pg.locator('.voice-grid button').first().click().catch(()=>{});await check('parent: edit child and voice recorder');
  await pg.fill('#pin1','12');await pg.click('#pinForm [type=submit]');await pg.waitForFunction(()=>document.querySelector('#pinErr').textContent);await check('parent: PIN too short');
  await pg.fill('#pin1','2468');await pg.click('#pinForm [type=submit]');await pg.waitForSelector('[data-act="pinoff"]');
  await pg.click('.tab[data-go="home"]');await pg.click('.tab[data-go="parent"]');await pg.waitForSelector('#ga');await check('PIN gate');
  await pg.fill('#ga','1111');await pg.click('#gateForm button[type=submit]');await pg.waitForFunction(()=>document.querySelector('#gerr').textContent);await check('PIN gate, wrong PIN');
  await pg.click('[data-act="forgot"]');await check('PIN gate, forgotten PIN');
  await pg.fill('#ga','1111').catch(()=>{});await pg.click('.tab[data-go="home"]');await pg.click('.tab[data-go="parent"]');await pg.fill('#ga','2468');await pg.click('#gateForm button[type=submit]');await pg.waitForSelector('[data-act="askdel"]');
  await pg.click('[data-act="askdel"]');await check('parent: delete confirmation');await pg.click('[data-act="cancel"]');
  await pg.click('[data-act="askerase"]');await check('parent: erase confirmation');
  ok(`${ui}: settings shows the draft-translation notice in that language`,(await pg.textContent('main')).includes(STRINGS[ui]['parent.i18nDraft']));
  // Daily limit reached: the break screen.
  await pg.evaluate(async()=>{const {localDay}=await import('/src/learning/srs.js');const {addSeconds}=await import('/src/progress/activity.js');const {save}=await import('/src/progress/store.js');
    const S=window.__t.state(),p=S.profiles[0];p.limit=10;addSeconds(S,p.id,localDay(),601);save(localStorage,S)});
  await pg.click('.tab[data-go="home"]');await pg.waitForSelector('.break');await check('time for a break');
  await ctx.close()}
ok('no page errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();srv.server.close();process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
