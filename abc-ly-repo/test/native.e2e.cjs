// The app inside a stand-in for the Capacitor shell (window.Capacitor is injected; this is NOT a real iOS test).
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d?'\n     '+JSON.stringify(d).slice(0,300):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const base=srv.url;
const b=await chromium.launch();
for(const [name,native] of [['browser',false],['native shell',true]]){
  const ctx=await b.newContext({viewport:{width:820,height:1180}}),pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));
  if(native)await pg.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios'}});
  await pg.goto(base+'/web/index.html');await pg.waitForSelector('#setup');await pg.waitForTimeout(800);
  const regs=await pg.evaluate(()=>navigator.serviceWorker.getRegistrations().then(r=>r.length));
  ok(`${name}: service worker ${native?'is not':'is'} registered`,native?regs===0:regs===1,regs);
  ok(`${name}: first screen shows and there are no script errors`,errs.length===0,errs);
  await pg.screenshot({path:process.env.SHOTS?`${process.env.SHOTS}/${native?'native':'web'}-ipad.png`:undefined}).catch(()=>{});
  await ctx.close();
}
await b.close();srv.server.closeAllConnections();srv.server.close();
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
