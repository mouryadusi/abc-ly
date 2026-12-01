// The educator workflow end to end in a real browser: record strokes, second-person approval, shipping gate,
// and what the child then sees. All stroke data here is a SYNTHETIC fixture that exists only inside this test.
// It is never written to content/ and says nothing about how any letter should be taught.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const {isApproved}=await import('../src/engine/strokes.js');const {validateStrokeFile}=await import('../src/content/strokefile.js');
const fs=require('fs'),path=require('path');const en=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../content/en.json'),'utf8'));
const srv=await startServer(0),b=await chromium.launch(),errs=[];
const ctx=await b.newContext({viewport:{width:1100,height:900},acceptDownloads:true,serviceWorkers:'block'}),pg=await ctx.newPage();
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const external=[];pg.on('request',r=>{if(!/^(data|blob):/.test(r.url())&&!r.url().startsWith(srv.url))external.push(r.url())});
await pg.goto(srv.url+'/web/stroke-author.html');await pg.waitForSelector('body[data-ready]');
const stroke=async(a,c)=>{await pg.locator('#cv').scrollIntoViewIfNeeded();const bx=await pg.locator('#cv').boundingBox();await pg.mouse.move(bx.x+bx.width*a[0],bx.y+bx.height*a[1]);await pg.mouse.down();await pg.mouse.move(bx.x+bx.width*c[0],bx.y+bx.height*c[1],{steps:10});await pg.mouse.up()};
const out=async()=>JSON.parse(await pg.inputValue('#out'));
ok('all four languages are offered, with letters from the lesson content',await pg.locator('#lg option').count()===4&&await pg.locator('#ch option').count()===52);
await pg.selectOption('#lg','en');await pg.selectOption('#ch','I');
await stroke([.5,.28],[.5,.72]);await stroke([.41,.285],[.59,.285]);await stroke([.41,.715],[.59,.715]);await stroke([.2,.2],[.3,.2]);
ok('four strokes counted',(await pg.textContent('#count')).startsWith('4'));
await pg.click('#undo');ok('undo removes the last stroke',(await pg.textContent('#count')).startsWith('3'));
await pg.click('#submit');ok('nothing is produced without a reference and an author name',(await pg.inputValue('#out'))===''&&(await pg.textContent('#err')).includes('reference')&&(await pg.textContent('#err')).includes('name'));
await pg.fill('#ref','SYNTHETIC FIXTURE, not a real reference');await pg.fill('#au','Fixture Author');await pg.click('#submit');
const sub=await out();
ok('the submission has an authored source, ordered strokes, 24 points each and the model-letter frame',sub.source.kind==='authored'&&sub.strokes.length===3&&sub.strokes[1].order===2&&sub.strokes.every(s=>s.points.length===24)&&sub.frame.font===en.font&&sub.frame.scale===.62);
ok('a submission is not approved and the shipping gate refuses it',sub.review.status==='submitted'&&!isApproved(sub)&&validateStrokeFile(en,{language:'en',strokeSets:[sub]}).length>0);
await pg.click('#tab-review');await pg.fill('#paste','not json');await pg.click('#load');ok('a broken file is refused with a reason',(await pg.textContent('#rerr')).includes('not a stroke file'));
await pg.click('#approve');ok('there is nothing to approve until a file is loaded',(await pg.textContent('#rerr')).includes('Load a file'));
await pg.fill('#paste',JSON.stringify(sub));await pg.click('#load');await pg.waitForSelector('#facts:not([hidden])');
ok('the reviewer sees the letter, author and reference',(await pg.textContent('#f-ch'))==='I'&&(await pg.textContent('#f-au'))==='Fixture Author'&&(await pg.textContent('#f-ref')).includes('SYNTHETIC'));
await pg.fill('#rv',' fixture author ');await pg.locator('#checks input').evaluateAll(x=>x.forEach(i=>i.checked=true));await pg.click('#approve');
ok('the author cannot approve their own strokes',(await pg.textContent('#rerr')).includes('different person')&&(await pg.inputValue('#out'))==='');
await pg.fill('#rv','Fixture Reviewer');await pg.locator('#checks input').first().uncheck();await pg.click('#approve');
ok('approval needs every check confirmed',(await pg.textContent('#rerr')).includes('all three'));
await pg.click('#changes');ok('asking for changes needs a note',(await pg.textContent('#rerr')).includes('what needs to change'));
await pg.fill('#note','Fixture note');await pg.click('#changes');const back=await out();
ok('a change request is recorded and cannot ship',back.review.status==='changes-requested'&&!back.source.reviewedBy&&!isApproved(back));
await pg.locator('#checks input').evaluateAll(x=>x.forEach(i=>i.checked=true));await pg.fill('#note','');
const dl=pg.waitForEvent('download');await pg.click('#approve');await pg.click('#dl');const file=await dl;const approved=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
ok('second-person approval produces a set that passes the shipping gate',approved.review.status==='approved'&&approved.review.reviewer==='Fixture Reviewer'&&approved.source.reviewedBy==='Fixture Reviewer'&&/^\d{4}-\d\d-\d\d$/.test(approved.review.reviewedOn)&&isApproved(approved)&&validateStrokeFile(en,{language:'en',strokeSets:[approved]}).length===0,validateStrokeFile(en,{language:'en',strokeSets:[approved]}));
ok('the download is named for its letter and status',file.suggestedFilename()==='strokes-en-49.approved.json');
const edited={...approved,strokes:approved.strokes.map((s,i)=>i?s:{...s,points:s.points.map(([x,y])=>[x+1,y])})};
await pg.fill('#paste',JSON.stringify(edited));await pg.click('#load');
ok('editing an approved file cancels the approval, and the tool says so',(await pg.textContent('#f-st')).includes('no longer valid')&&!isApproved(edited));
ok('the tool makes no request outside this server',external.length===0,external);

// ---- what the child sees, with the fixture served in memory in place of the (empty) shipped file ----
const child=async sets=>{const c=await b.newContext({viewport:{width:820,height:1100},serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/content/strokes/en.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({language:'en',strokeSets:sets})}));
  await p.goto(srv.url+'/web/index.html');await p.waitForSelector('#setup');const next=()=>p.click('#setup [type=submit]');
  await next();await next();await p.fill('#nm','Mira');await next();await next();await next();await p.waitForSelector('.tile');await p.locator('.tile[data-c="I"]').click();await p.waitForSelector('.glyph');return p};
for(const [label,set] of [['submitted',sub],['edited-after-approval',edited]]){const p=await child([set]);
  ok(`${label} strokes are never shown to a child`,await p.locator('[data-act=demo]').count()===0);await p.context().close()}
const p=await child([approved]);
ok('approved strokes give the child a replay button and a demonstration box',await p.locator('[data-act=demo]').count()===1&&await p.locator('.demo-box canvas').count()===2);
await p.click('[data-act=stage][data-s="1"]');await p.waitForSelector('#ink');
const draw=async pts=>{await p.locator('#ink').scrollIntoViewIfNeeded();const bx=await p.locator('#ink').boundingBox();await p.mouse.move(bx.x+bx.width*pts[0][0],bx.y+bx.height*pts[0][1]);await p.mouse.down();await p.mouse.move(bx.x+bx.width*pts[1][0],bx.y+bx.height*pts[1][1],{steps:12});await p.mouse.up()};
const I=[[[.5,.28],[.5,.72]],[[.41,.285],[.59,.285]],[[.41,.715],[.59,.715]]];
for(const s of [I[1],I[0],I[2]])await draw(s);await p.click('[data-act=check]');
const wrong=await p.textContent('#fb');ok('writing the strokes in the wrong order gives one specific tip',/order/i.test(wrong),wrong);
await p.click('[data-act=clear]');for(const s of I)await draw(s);await p.click('[data-act=check]');
const right=await p.textContent('#fb');ok('writing them as approved passes',await p.locator('#fb.ok').count()===1,right);
ok('no page or console errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();srv.server.close();process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
