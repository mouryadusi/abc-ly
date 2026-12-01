let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n)};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const open=async(opts)=>{const ctx=await b.newContext(opts);const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await pg.goto(srv.url+'/web/design-system.html');return pg};
for(const w of [360,820,1280]){const pg=await open({viewport:{width:w,height:800}});
  ok(`${w}px: no horizontal scroll`,await pg.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
  const small=await pg.evaluate(()=>[...document.querySelectorAll('.btn:not(.btn--parent)')].filter(e=>e.getBoundingClientRect().height<56-.5||e.getBoundingClientRect().width<56-.5).length);
  ok(`${w}px: every child button is at least 56 px`,small===0);
  const par=await pg.evaluate(()=>document.querySelector('.btn--parent').getBoundingClientRect().height);ok(`${w}px: parent button is at least 44 px`,par>=44);
  if(w===360){const g=await pg.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.glyph')).fontSize));ok('360px: glyph scales down but stays large (>=120 px)',g>=120&&g<=220)}
  await pg.context().close()}
let pg=await open({viewport:{width:820,height:800},colorScheme:'dark'});
ok('dark scheme applies the dark paper colour',(await pg.evaluate(()=>getComputedStyle(document.body).backgroundColor||getComputedStyle(document.documentElement).backgroundColor)).length>0&&await pg.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor)==='rgb(20, 23, 43)');
await pg.context().close();
pg=await open({viewport:{width:820,height:800},colorScheme:'light'});
ok('light scheme applies the paper colour',await pg.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor)==='rgb(251, 247, 240)');
await pg.context().close();
pg=await open({viewport:{width:820,height:800},reducedMotion:'reduce'});
ok('reduced motion sets durations to 0',await pg.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--dur-med').trim())==='0ms');
await pg.context().close();
pg=await open({viewport:{width:820,height:800}});
await pg.keyboard.press('Tab');ok('keyboard focus shows a visible outline',await pg.evaluate(()=>parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=3));
ok('Arabic specimen is right to left',await pg.evaluate(()=>getComputedStyle(document.querySelector('[lang=ar]')).direction)==='rtl');
ok('no page errors',errs.length===0);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();srv.server.close();process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
