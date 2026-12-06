// Offline use of a built release in a real browser: first visit saves the app, then it runs with the server
// switched off, and a new release replaces the old one only as a whole. Headless Chromium only.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const fs=require('fs'),os=require('os'),path=require('path');
const {startServer}=await import('../scripts/serve.mjs');const {build}=await import('../scripts/build.mjs');const {render}=await import('../scripts/precache.mjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'abcly-offline-'));const first=build(dir);
let srv=await startServer(0,dir);const port=new URL(srv.url).port,base=srv.url;
const stop=()=>new Promise(r=>{srv.server.closeAllConnections();srv.server.close(r)});
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844}}),errs=[];
const open=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));return p};
let pg=await open();await pg.goto(base+'/');await pg.waitForURL('**/web/index.html');await pg.waitForSelector('#setup');
ok('the published root leads to the app (explicit file, see docs/IOS_WHITE_SCREEN_DIAGNOSIS.md)',new URL(pg.url()).pathname==='/web/index.html',pg.url());  // the root redirects to the explicit file: a folder path has no extension and loops inside Capacitor
await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForFunction(()=>navigator.serviceWorker.controller);
const saved=await pg.evaluate(async()=>{const keys=await caches.keys(),c=await caches.open(keys[0]);return{keys,n:(await c.keys()).length}});
ok('the first visit saves every app file under the release version',saved.keys.length===1&&saved.keys[0]==='abcly-'+first.version&&saved.n===first.files,saved);
await stop();
let reachable=true;try{await fetch(base+'/web/index.html')}catch{reachable=false}ok('the server really is switched off',!reachable);
await pg.reload();await pg.waitForSelector('#setup');ok('reload works with no server',true);
const next=()=>pg.click('#setup [type=submit]');await next();await next();await pg.fill('#nm','Mira');await next();await next();await next();await pg.waitForSelector('.tile');
for(const [code,n] of [['te',52],['hi',46],['ar',28],['en',52]]){await pg.locator(`.lang-chip.world-${code}`).click();await pg.waitForFunction(k=>document.querySelectorAll('.tile').length===k,n);
  await pg.locator('.tile').first().click();await pg.click('.stage[data-s="1"]');await pg.waitForSelector('#ink');
  const font=await pg.evaluate(async c=>{await document.fonts.ready;const f={en:'Andika',te:'Noto Sans Telugu',hi:'Noto Sans Devanagari',ar:'Noto Naskh Arabic'}[c];return[...document.fonts].some(x=>x.family.replace(/"/g,'')===f&&x.status==='loaded')},code);
  ok(`offline ${code}: letters, writing canvas and the model font all load`,font);await pg.click('[data-go=home]');await pg.waitForSelector('.tile')}
await pg.click('.tab[data-go=play]');await pg.click('[data-act=game][data-g=pairs]');ok('offline games work',await pg.locator('.cardface').count()===8);
await pg.goto(base+'/web/index.html#home');await pg.waitForSelector('.tile');ok('a fresh navigation offline keeps the child’s progress',(await pg.textContent('h1')).includes('Mira'));

// ---- a broken release must not replace a working one ----
const sw=path.join(dir,'web/precache.js'),good=fs.readFileSync(sw,'utf8'),files=JSON.parse(good.slice(good.indexOf('{'),good.lastIndexOf('}')+1)).files;
fs.writeFileSync(sw,render('broken000000',[...files,'js/missing.js']));
srv=await startServer(Number(port),dir);
const state=await pg.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update().catch(()=>{});const w=r.installing;
  if(w)await new Promise(done=>{const t=()=>{if(w.state==='redundant'||w.state==='installed')done()};w.addEventListener('statechange',t);t()});
  return{waiting:!!r.waiting,keys:await caches.keys()}});
ok('a release with a missing file is rejected and the old one stays',!state.waiting&&state.keys.includes('abcly-'+first.version),state);

// ---- a good release waits, then takes over whole ----
const home=path.join(dir,'web/js/screens/home.js');fs.writeFileSync(home,fs.readFileSync(home,'utf8')+"\nwindow.__release = 2;\n");
fs.writeFileSync(sw,render('second000000',files));
await pg.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();
  await new Promise(done=>{const t=()=>r.waiting?done():setTimeout(t,100);t()})});
await pg.reload();await pg.waitForSelector('.tile');ok('while the app is open the old release keeps serving every file',await pg.evaluate(()=>window.__release===undefined));
await pg.close();await new Promise(r=>setTimeout(r,1000));
pg=await open();await pg.goto(base+'/web/#home');await pg.waitForSelector('.tile');
await pg.waitForFunction(async()=>(await caches.keys()).join()==='abcly-second000000');
ok('after reopening, the new release is in use and the old files are removed',await pg.evaluate(()=>window.__release===2));
ok('progress survives the update',(await pg.textContent('h1')).includes('Mira'));
ok('no page errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();await stop();fs.rmSync(dir,{recursive:true,force:true});process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
