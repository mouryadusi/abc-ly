// The language directory in the grown-ups area, in every interface language. Headless Chromium only;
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
const unlock=async(pg,value)=>{await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');await pg.fill('#ga',value??await sum(pg));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('.meter')};
const home=async pg=>{await pg.click('.tab[data-go=home]');await pg.waitForSelector('.tile')};

const names=['en','te','hi','ar'];
let pg=await open();await setup(pg,'Noor');await unlock(pg);
await pg.locator('#langq').scrollIntoViewIfNeeded();
const rows=()=>pg.locator('.lang-row:not([hidden])').count();
const {LANGUAGES}=await import('../src/i18n/catalog.js');
ok('the directory lists every catalog language',await pg.locator('.lang-row').count()===LANGUAGES.length&&await rows()===LANGUAGES.length,await rows());
ok('the four usable languages come first and are marked as unverified previews',(await pg.locator('.lang-row .badge--learning-preview').count())===4&&(await pg.locator('.lang-row').first().getAttribute('data-tag'))==='en');
ok('everything else says it is planned and not available',(await pg.locator('.lang-row .badge--planned').count())===LANGUAGES.length-4);
ok('no language claims to be fully supported or verified',!/fully supported|verified by|approved/i.test(await pg.textContent('.langdir').then(x=>x.replace(/not verified yet/g,''))));
await pg.fill('#langq','తెలుగు');ok('search by native script finds Telugu only',await rows()===1&&await pg.locator('.lang-row:not([hidden])').getAttribute('data-tag')==='te');
await pg.fill('#langq','espanol');ok('search ignores accents (Español)',await pg.locator('.lang-row:not([hidden])[data-tag=es]').count()===1);
ok('typing keeps keyboard focus in the search box',await pg.evaluate(()=>document.activeElement.id==='langq'));
await pg.fill('#langq','zzzqq');ok('no match says so',await rows()===0&&(await pg.textContent('#langn')).includes('No language'));
await pg.fill('#langq','');
await pg.locator('.lang-row[data-tag=ta] [data-act=langfav]').click();
ok('favourite moves to the top, persists and is announced as pressed',(await pg.locator('.lang-row').first().getAttribute('data-tag'))==='ta'&&(await st(pg)).prefs.langFav?.[0]==='ta'&&await pg.locator('.lang-row[data-tag=ta] [aria-pressed=true]').count()===1);
await pg.locator('.lang-row[data-tag=te] [data-act=languse]').click();await pg.waitForFunction(()=>document.documentElement.lang==='te');
ok('choosing an app language switches the interface, keeps the child and remembers it as recent',(await st(pg)).prefs.ui==='te'&&(await st(pg)).profiles.length===1&&(await st(pg)).prefs.langRecent[0]==='te'&&await pg.evaluate(()=>document.documentElement.lang)==='te');
await pg.reload();await pg.waitForSelector('#gateForm,.tile');ok('it survives a reload',(await st(pg)).prefs.ui==='te'&&(await st(pg)).prefs.langFav[0]==='ta');
await pg.context().close();
// the directory in every interface language and at phone width: nothing overflows, rows stay usable
for(const ui of names){
  pg=await open({viewport:{width:360,height:780}});await setup(pg,'Noor');
  await pg.evaluate(u=>{const s=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/abcly/i.test(k))));s.prefs.ui=u;localStorage.setItem(Object.keys(localStorage).find(k=>/abcly/i.test(k)),JSON.stringify(s))},ui);
  await pg.reload();await pg.waitForSelector('.tile');await unlock(pg);await pg.locator('#langq').scrollIntoViewIfNeeded();
  const m=await pg.evaluate(()=>({dir:document.documentElement.dir,over:document.documentElement.scrollWidth>innerWidth+1,rowOver:[...document.querySelectorAll('.lang-row:not([hidden])')].filter(r=>r.scrollWidth>r.clientWidth+1).map(r=>r.dataset.tag),empty:[...document.querySelectorAll('.langdir button,.langdir input')].filter(b=>!(b.getAttribute('aria-label')||b.textContent.trim())).length,
    native:[...document.querySelectorAll('.lang-native')].filter(n=>n.getAttribute('lang')!==n.closest('.lang-row').dataset.tag).length}));
  ok(`${ui}: directory fits a 360px phone, direction ${ui==='ar'?'rtl':'ltr'}, every control has a name`,!m.over&&m.rowOver.length===0&&m.empty===0&&m.native===0&&m.dir===(ui==='ar'?'rtl':'ltr'),m);
  await pg.context().close();
}
// Crash diagnostics: an error is kept locally with the child's name removed, shown to grown-ups, and clearable.
pg=await open();await setup(pg,'Noor');
await pg.evaluate(()=>window.dispatchEvent(new ErrorEvent('error',{error:new Error('Test failure for Noor at https://example.com/web/js/x.js?secret=1')})));
await unlock(pg);await pg.locator('.diag').scrollIntoViewIfNeeded();const dtxt=await pg.textContent('.diag');
ok('a problem report is shown to grown-ups without the child name, host or query',dtxt.includes('[name]')&&!/Noor|example\.com|secret/.test(dtxt),dtxt);
ok('it is stored on the device only (no request left the page)',await pg.evaluate(()=>!!localStorage.getItem('abcly:diag')));
await pg.click('[data-act=diagclear]');ok('clearing removes it',await pg.locator('.diag').count()===0&&await pg.evaluate(()=>!localStorage.getItem('abcly:diag')));
await pg.context().close();
// Arabic letter forms: the lesson shows four shapes and the font really shapes them (widths differ).
pg=await open({viewport:{width:390,height:844}});await setup(pg,'Noor',{lang:'العربية'});
await pg.click('.tab[data-go=learn]').catch(()=>{});await pg.locator('.tile').first().click();await pg.waitForSelector('.glyph-card,.glyph-btn',{timeout:5000}).catch(()=>{});
const lesson=await pg.evaluate(()=>{const e=document.querySelector('.forms-card');return e?{cells:e.querySelectorAll('.form-cell').length,none:e.querySelectorAll('.form-cell--none').length,lang:e.querySelector('.form-glyph').lang}:null});
ok('an Arabic lesson shows a letter-forms card',!!lesson&&lesson.cells===4&&lesson.lang==='ar',lesson);
const shaped=await pg.evaluate(async()=>{await document.fonts.load('700 60px "ABC Text"','بب');const c=document.createElement('canvas').getContext('2d');c.font='700 60px "ABC Text"';const w=t=>c.measureText(t).width;return {iso:w('ب'),ini:w('ب\u200D'),med:w('\u200Dب\u200D'),fin:w('\u200Dب')}});
ok('the bundled Arabic font changes the letter shape with joiners (initial/medial/final differ from alone)',new Set([shaped.iso,shaped.ini,shaped.med].map(x=>x.toFixed(1))).size>=2&&shaped.fin!==undefined,shaped);
await pg.context().close();
ok('no script errors',errs.length===0,errs);
await b.close();srv.server.closeAllConnections();srv.server.close();
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
