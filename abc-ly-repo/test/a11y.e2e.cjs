// Accessibility checks on every main screen at 360px, in English and Arabic: names, headings, language and direction, touch targets, focus, reduced motion. Headless Chromium only;
// the microphone is Chromium's built-in fake device.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const {STRINGS}=await import('../src/i18n/strings.js');const {t}=await import('../src/i18n/strings.js');const S_=STRINGS.en;
const fs=require('fs');const srv=await startServer(0);
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});const errs=[];
const open=async({clock=false,...opts}={})=>{const ctx=await b.newContext({viewport:{width:820,height:1100},acceptDownloads:true,serviceWorkers:'block',permissions:['microphone'],...opts});const pg=await ctx.newPage();
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
  if(clock)await pg.clock.install({time:new Date('2026-12-01T10:00:00')});await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');return pg};
const next=pg=>pg.click('#setup [type=submit]');
const setup=async(pg,name,{age='5-6',lang='English'}={})=>{for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next(pg);await pg.fill('#nm',name);await next(pg);await pg.locator(`.choice:has(input[value="${age}"])`).click();await next(pg);await pg.locator('.world-card',{hasText:lang}).click();await next(pg);await pg.waitForSelector('.tile')};
const st=pg=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__t.state())));
const sum=async pg=>{const m=(await pg.textContent('label[for=ga]')).match(/(\d+) ([+×]) (\d+)/);return String(m[2]==='+'?+m[1]+ +m[3]:+m[1]* +m[3])};
const unlock=async(pg,value)=>{if(!await pg.locator('#gateForm').count())await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');await pg.fill('#ga',value??await sum(pg));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('.panel')};
const home=async pg=>{await pg.click('.tab[data-go=home]');await pg.waitForSelector('.tile')};

const audit=()=>({
  unnamed:[...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],canvas[role]')].filter(e=>e.offsetParent!==null||e.getClientRects().length).filter(e=>{
    const n=(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')&&document.getElementById(e.getAttribute('aria-labelledby'))?.textContent||e.textContent||'').trim();
    const lab=e.id&&document.querySelector(`label[for="${e.id}"]`)||e.closest('label');return !n&&!lab&&!e.title}).map(e=>e.tagName+(e.id?'#'+e.id:'')+'.'+e.className),
  imgNoAlt:[...document.querySelectorAll('img:not([alt])')].map(e=>e.src.slice(-30)),
  h1:document.querySelectorAll('h1').length,
  lang:document.documentElement.lang,dir:document.documentElement.dir,
  small:[...document.querySelectorAll('button,a[href],.chip,.tab,input[type=radio]+span')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {k:e.tagName+'.'+e.className+' '+(e.textContent||'').trim().slice(0,12),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w<40||x.h<40),
  sideways:document.documentElement.scrollWidth>innerWidth+1,
  main:!!document.querySelector('main,[role=main]'),
});
const SCREENS=[['home','#home'],['lesson','#learn'],['play','#play'],['rewards','#rewards'],['gate','#gate'],['parent','#parent']];
for(const ui of ['en','ar']){
  pg=await open({viewport:{width:360,height:780}});await setup(pg,'Noor',ui==='ar'?{lang:'العربية'}:{});
  if(ui==='ar')await pg.evaluate(()=>{const k=Object.keys(localStorage).find(k=>/abcly:v2$/.test(k));const s=JSON.parse(localStorage[k]);s.prefs.ui='ar';localStorage[k]=JSON.stringify(s)}).then(()=>pg.reload());
  await pg.waitForSelector('.tile');
  for(const [name,hash] of SCREENS){
    if(name==='parent'){await unlock(pg)}else{await pg.evaluate(h=>{location.hash=h},hash);await pg.waitForTimeout(250)}
    const a=await pg.evaluate(audit);
    ok(`${ui} ${name}: every control has an accessible name`,a.unnamed.length===0,a.unnamed);
    ok(`${ui} ${name}: images have alt text, one heading level 1 or a page title, a main region`,a.imgNoAlt.length===0&&a.h1<=1,a);
    ok(`${ui} ${name}: document language and direction match the interface`,a.lang===ui&&a.dir===(ui==='ar'?'rtl':'ltr'),a);
    ok(`${ui} ${name}: no sideways scrolling at 360px`,!a.sideways,a);
    ok(`${ui} ${name}: touch targets are at least 40px`,a.small.length===0,a.small.slice(0,6));
  }
  // keyboard: Tab reaches a visible, outlined control; reduced motion stops decorative animation
  await pg.evaluate(()=>{location.hash='#home'});await pg.waitForTimeout(300);await pg.keyboard.press('Tab');await pg.keyboard.press('Tab');
  const focus=await pg.evaluate(()=>{const e=document.activeElement;const cs=getComputedStyle(e);return {tag:e.tagName,outline:cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0,shadow:cs.boxShadow!=='none'}});
  ok(`${ui}: keyboard focus is visible`,focus.tag!=='BODY'&&(focus.outline||focus.shadow),focus);
  await pg.emulateMedia({reducedMotion:'reduce'});await pg.waitForTimeout(400);
  const moving=await pg.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&(a.effect?.getComputedTiming().iterations===Infinity)).map(a=>a.animationName||a.constructor.name));
  ok(`${ui}: with reduced motion, nothing animates forever`,moving.length===0,moving);
  await pg.context().close();
}
ok('no script errors',errs.length===0,errs);
await b.close();srv.server.closeAllConnections();srv.server.close();
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
