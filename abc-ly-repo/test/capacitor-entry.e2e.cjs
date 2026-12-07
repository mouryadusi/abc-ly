// Start-up inside an emulation of Capacitor's iOS file handler. The emulation applies the rule that matters for the white screen:
// a request whose path has no file extension is answered with the root index.html instead of the file or folder asked for; a missing
// file is a 404. It is NOT WKWebView, so it cannot show WebKit-specific problems; it shows whether this app's own entry point,
// redirect, imports and files work under that rule, and what the user sees when a file is missing or a script is broken.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,500):''))};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav'};
function capacitorServer(root){const log=[];const s=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);const routed=(p===''||p==='/'||path.extname(p)==='')?'/index.html':p;
  const f=path.join(root,routed);log.push({asked:p,served:routed,status:null});const e=log[log.length-1];
  fs.readFile(f,(err,b)=>{if(err){e.status=404;return res.writeHead(404).end()}e.status=200;res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'}).end(b)})});
  return new Promise(r=>s.listen(0,'127.0.0.1',()=>r({url:'http://127.0.0.1:'+s.address().port,log,close:()=>{s.closeAllConnections();s.close()}})))}
(async()=>{
const {build}=await import('../scripts/build.mjs');const b=await chromium.launch();
const mk=()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'abcly-cap-'));build(d);return d};
async function run(root,{wait='#setup, .tile',ms=15000,store}={}){const srv=await capacitorServer(root);const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios'}});if(store)await ctx.addInitScript(s=>{try{localStorage.setItem(s[0],s[1])}catch(e){}},store);
  const pg=await ctx.newPage();const errs=[],cons=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')cons.push(m.text())});
  await pg.goto(srv.url+'/').catch(()=>{});const reached=await pg.waitForSelector(wait,{timeout:ms,state:'attached'}).then(()=>true).catch(()=>false);
  return {pg,srv,ctx,reached,errs,cons}}
const done=async r=>{await r.ctx.close();r.srv.close()};

// 1. the real build starts
let d=mk(),r=await run(d);
ok('the real build reaches the first screen when extensionless paths are answered with the root page',r.reached);
ok('it ends on the explicit file web/index.html',new URL(r.pg.url()).pathname==='/web/index.html',r.pg.url());
ok('no request failed (no 404)',r.srv.log.filter(e=>e.status===404).length===0,r.srv.log.filter(e=>e.status===404));
ok('no request other than the root asked for a path without an extension',r.srv.log.every(e=>e.asked==='/'||/\.[a-z0-9]+$/i.test(e.asked)),r.srv.log.filter(e=>e.asked!=='/'&&!/\.[a-z0-9]+$/i.test(e.asked)));
ok('the page reported that start-up finished (stage "screen", booted)',await r.pg.evaluate(()=>window.__abclyBooted===true&&window.__abclyStage==='screen'));
ok('no boot-failure panel and no script errors',(await r.pg.locator('#boot-fail').count())===0&&r.errs.length===0,r.errs);
const tiles=await r.pg.locator('#setup, .tile').count();ok('onboarding shows for a new user',(await r.pg.locator('#setup').count())>0||tiles>0);
await done(r);

// 2. negative control: the old redirect to the folder "web/" never leaves the root page under this rule
let old=fs.readFileSync(path.join(d,'index.html'),'utf8').replace('web/index.html','web/');fs.writeFileSync(path.join(d,'index.html'),old);
r=await run(d,{ms:3500});
ok('control: the old redirect to "web/" never loads the app (the root page is served again instead)',!r.reached&&!r.srv.log.some(e=>e.asked.endsWith('/web/js/app.js')),r.srv.log.slice(0,6));
ok('control: it requests the root page repeatedly (a redirect loop)',r.srv.log.filter(e=>e.served==='/index.html').length>=2,r.srv.log.length);
await done(r);fs.rmSync(d,{recursive:true});

// 3. a module that cannot be loaded gives a visible report, not a blank page
d=mk();fs.rmSync(path.join(d,'web/js/core.js'));r=await run(d,{wait:'#boot-fail',ms:8000});
const txt=r.reached?await r.pg.locator('#boot-fail').innerText():'';
ok('a missing module shows the start-up report naming the file',r.reached&&/core\.js/.test(txt)&&/stage:/.test(txt),txt);
ok('the report has a Try again button and is not blank',await r.pg.locator('#boot-fail button').count()===1&&txt.length>80);
const leak=await r.pg.evaluate(()=>{window.__abcly.fail(new SyntaxError('Unexpected token in JSON at "{\"profiles\":[\"Zara\"]}" and \'Zara\' url https://x.test/a?name=Zara#Zara'));return document.getElementById('boot-fail').innerText});
ok('quoted fragments and URL queries are removed from reported errors (a JSON error can quote stored data)',!/Zara/.test(leak),leak);
await done(r);fs.rmSync(d,{recursive:true});

// 4. a script with a syntax error
d=mk();fs.appendFileSync(path.join(d,'web/js/fx.js'),'\nconst = ;\n');r=await run(d,{wait:'#boot-fail',ms:8000});
ok('a syntax error in a module shows the start-up report',r.reached&&/fx\.js|SyntaxError|Unexpected/.test(await r.pg.locator('#boot-fail').innerText()));
await done(r);fs.rmSync(d,{recursive:true});

// 5. missing lesson content: the app's own error screen (with a retry button) shows, and the cause is recorded without child data
d=mk();fs.rmSync(path.join(d,'content/en.json'));
r=await run(d,{wait:'[data-act=retry]',ms:8000,store:['abcly:v2',JSON.stringify({v:2,profiles:[{id:'p1',name:'Zara',age:'5-6',language:'en',buddy:'sky'}],activeId:'p1',progress:{p1:{}},prefs:{},lock:{}})]});
ok('missing lesson content shows the app error screen with Try again',r.reached);
ok('no boot-failure panel is layered on top of it',(await r.pg.locator('#boot-fail').count())===0);
const diag=await r.pg.evaluate(()=>localStorage.getItem('abcly:diag')||'');ok('the cause was recorded locally and the child\'s name is not in it',/boot-content/.test(diag)&&!/Zara/.test(diag),diag.slice(0,300));
await done(r);fs.rmSync(d,{recursive:true});

console.log(`${pass} passed, ${fail} failed`);await b.close();process.exit(fail?1:0);
})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
