// Touch behaviour as an installed iPhone app sees it (touch screen, Capacitor-style file rule). Chromium, not WKWebView.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,400):''))};
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
(async()=>{
const {build}=await import('../scripts/build.mjs');const d=fs.mkdtempSync(path.join(os.tmpdir(),'abcly-touch-'));build(d);
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/'||!path.extname(p))p='/index.html';fs.readFile(path.join(d,p),(e,b)=>e?r.writeHead(404).end():r.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream'}).end(b))});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+s.address().port+'/';
const b=await chromium.launch();
for(const [w,h,label] of [[375,667,'small iPhone'],[390,844,'iPhone'],[820,1180,'iPad']]){
  const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:w<700,deviceScaleFactor:2});
  await ctx.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios'}});
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.goto(url);await pg.waitForSelector('#setup');
  ok(label+': the test hook that exposes saved data (window.__t) does not exist inside the installed app',await pg.evaluate(()=>typeof window.__t==='undefined'));
  const inView=()=>pg.evaluate(()=>{const r=document.querySelector('#setup button[type=submit]').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1});
  const step=()=>pg.evaluate(()=>document.querySelector('.onboard')?.dataset.step);
  const logo=await pg.evaluate(()=>{const e=document.querySelector('.brand');return {tag:e.tagName,sel:getComputedStyle(e).userSelect||getComputedStyle(e).webkitUserSelect,callout:getComputedStyle(e).webkitTouchCallout}});
  ok(label+': during first-run the logo is not a control (it cannot leave onboarding)',logo.tag==='DIV',logo);
  ok(label+': logo and headings cannot be selected by a long press',logo.sel==='none'&&await pg.evaluate(()=>getComputedStyle(document.querySelector('h1')).userSelect==='none'),logo);
  ok(label+': the next button is fully on screen on step 1',await inView());
  await pg.tap('#setup button[type=submit]');await pg.waitForFunction(()=>document.querySelector('.onboard')?.dataset.step==='promise');
  ok(label+': promise screen: the Continue button is fully on screen without scrolling',await inView());
  await pg.tap('#setup button[type=submit]');await pg.waitForFunction(()=>document.querySelector('.onboard')?.dataset.step==='name');
  ok(label+': the promise screen moves on after one tap',(await step())==='name');
  ok(label+': the name field can still be selected and typed in',await pg.evaluate(()=>getComputedStyle(document.querySelector('#nm')).userSelect==='text'));
  await pg.fill('#nm','Mia');await pg.tap('#setup button[type=submit]');await pg.waitForFunction(()=>document.querySelector('.onboard')?.dataset.step==='age');
  await pg.tap('#setup button[type=submit]');await pg.waitForFunction(()=>document.querySelector('.onboard')?.dataset.step==='world');
  await pg.tap('#setup button[type=submit]');await pg.waitForSelector('.tabs',{timeout:8000}).catch(()=>{});
  ok(label+': onboarding finishes and reaches the home screen',await pg.locator('.tabs').count()>0&&await pg.evaluate(()=>location.hash.includes('home')||!!document.querySelector('.tabs')));
  const brand=await pg.evaluate(()=>document.querySelector('.brand').tagName);ok(label+': on the home screen the logo is a button',brand==='BUTTON',brand);
  await pg.tap('[data-go=parent]').catch(()=>{});await pg.waitForTimeout(300);
  await pg.tap('.brand');await pg.waitForTimeout(300);
  ok(label+': tapping the logo goes to the learning home',await pg.evaluate(()=>/home|^#?$/.test(location.hash)||!!document.querySelector('[data-kind~=child] .go-card, .home-grid, .stage-hero')),await pg.evaluate(()=>location.hash));
  ok(label+': no script errors',errs.length===0,errs);
  await ctx.close();
}
await b.close();s.close();fs.rmSync(d,{recursive:true});console.log(`e2e touch: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
