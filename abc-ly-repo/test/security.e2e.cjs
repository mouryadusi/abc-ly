// Browser checks for defects found by the independent audit (4 Dec): the URL-hash route bypass, two tabs overwriting each other,
// the grown-ups area re-locking when the app is hidden, and a browser that blocks storage. Headless Chromium only.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:820,height:1100},serviceWorkers:'block'});
const open=async(c=ctx)=>{const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup, .tile');return pg};
const next=pg=>pg.click('#setup [type=submit]');
const setup=async(pg,name)=>{for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next(pg);await pg.fill('#nm',name);await next(pg);await pg.locator('.choice:has(input[value="5-6"])').click();await next(pg);await pg.locator('.choice').first().click();await next(pg);await pg.waitForSelector('.tile',{timeout:8000}).catch(()=>{})};
const sum=async pg=>{const m=(await pg.textContent('label[for=ga]')).match(/(\d+) ([+×]) (\d+)/);return String(m[2]==='+'?+m[1]+ +m[3]:+m[1]* +m[3])};

const pg=await open();
// first-run flow can differ; get to a home screen with one child
for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next(pg);
await pg.fill('#nm','Mira');await next(pg);
for(let k=0;k<4&&!(await pg.locator('.tile').count());k++){const c=pg.locator('.choice').first();if(await c.count())await c.click();await next(pg).catch(()=>{});await pg.waitForTimeout(150)}
await pg.waitForSelector('.tile',{timeout:8000});

await pg.evaluate(()=>{location.hash='#rewards'});await pg.waitForTimeout(200);
const onRewards=await pg.locator('.tile').count()===0;
await pg.evaluate(()=>{location.hash='#constructor'});await pg.waitForTimeout(300);
ok('an inherited object name in the URL (#constructor) is not a route: it falls back to home',onRewards&&await pg.locator('.tile').count()>0);
await pg.evaluate(()=>{location.hash='#__proto__'});await pg.waitForTimeout(300);
ok('#__proto__ does not break the app',await pg.locator('.tile').count()>0);

// two tabs sharing storage
const pg2=await open();
const before=await pg2.evaluate(()=>window.__t.state().profiles.length);
await pg.evaluate(()=>{const s=JSON.parse(localStorage['abcly:v2']);s.profiles.push({id:'x2',name:'Ravi',age:'5-6',language:'en',buddy:'sky',limit:0,createdAt:1});s.progress.x2={};s.rev=(s.rev||0)+1;localStorage['abcly:v2']=JSON.stringify(s)});
await pg2.waitForFunction(n=>window.__t.state().profiles.length>n,before,{timeout:4000}).catch(()=>{});
ok('a change saved in one tab appears in the other instead of being overwritten later',(await pg2.evaluate(()=>window.__t.state().profiles.length))===before+1);

// memory game: leaving after a mismatched pair must not leave the deck frozen
await pg.click('.tab[data-go=play]');await pg.click('[data-act=games]').catch(()=>{});await pg.click('[data-act=game][data-g=pairs]');await pg.waitForSelector('.cardface');
await pg.evaluate(()=>{const g=window.__t.game().m;const d=g.deck;let a=0,b=d.findIndex((c,i)=>i>0&&c.ch!==d[0].ch);document.querySelectorAll('.cardface')[a].click();document.querySelectorAll('.cardface')[b].click()});
await pg.evaluate(()=>{location.hash='#home'});await pg.waitForSelector('.tile');await pg.evaluate(()=>{location.hash='#play'});await pg.waitForSelector('.tab[aria-current=page]');
await pg.click('[data-act=game][data-g=pairs]').catch(()=>{});await pg.waitForSelector('.cardface');
ok('memory game: going away right after a mismatched pair does not freeze the deck',(await pg.evaluate(()=>window.__t.game().m.open.length))<2);
await pg.evaluate(()=>{location.hash='#home'});await pg.waitForSelector('.tile');

// grown-ups area locks when the app is hidden
await pg.bringToFront();
await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');await pg.fill('#ga',await sum(pg));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('.meter');
await pg.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'))});
await pg.waitForSelector('#gateForm',{timeout:3000}).catch(()=>{});
ok('sending the app to the background locks the grown-ups area again',await pg.locator('#gateForm').count()===1&&await pg.locator('.meter').count()===0);

// storage blocked by the browser
const bctx=await b.newContext({serviceWorkers:'block'});await bctx.addInitScript(()=>{Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('blocked','SecurityError')}})});
const bp=await bctx.newPage();bp.on('pageerror',e=>errs.push('blocked-ctx: '+e.message));await bp.goto(srv.url+'/web/index.html');
ok('with storage blocked the app still opens (it runs from memory) instead of staying on the loading skeleton',await bp.waitForSelector('#setup',{timeout:8000}).then(()=>true).catch(()=>false));
ok('no uncaught page errors in the checks above',errs.length===0,errs);
console.log(`${pass} passed, ${fail} failed`);await b.close();srv.server.closeAllConnections();srv.server.close();process.exit(fail?1:0);
})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
