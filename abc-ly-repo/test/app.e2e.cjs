// Real-browser journeys for the actual app (web/index.html), served over http. Headless Chromium only.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n)};
const T=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const URLP=srv.url+'/web/index.html';
const open=async(opts={},init)=>{const ctx=await b.newContext({viewport:{width:820,height:1100},hasTouch:true,acceptDownloads:true,serviceWorkers:'block',...opts});const pg=await ctx.newPage();
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());if(init)await pg.addInitScript(init);return pg};
const stroke=async(pg,pts)=>{await pg.locator('#ink').scrollIntoViewIfNeeded();const bx=await pg.locator('#ink').boundingBox();const P=pts.map(([x,y])=>[bx.x+bx.width*x,bx.y+bx.height*y]);await pg.mouse.move(...P[0]);await pg.mouse.down();for(const q of P.slice(1))await pg.mouse.move(q[0],q[1],{steps:10});await pg.mouse.up()};
const st=pg=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__t.state())));
// Setup is one short step per screen: (hello, promise,) name, age, world. These helpers walk it as a grown-up would.
const next=pg=>pg.click('#setup [type=submit]');
const toName=async pg=>{await pg.waitForSelector('#setup');for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next(pg)};
const create=async(pg,name,langLabel)=>{await toName(pg);await pg.fill('#nm',name);await next(pg);await pg.waitForSelector('.choices');await next(pg);await pg.waitForSelector('.worlds');if(langLabel)await pg.locator('.world-card',{hasText:langLabel}).click();await next(pg)};
const audit=async(pg,label)=>{const r=await pg.evaluate(()=>{const bad=[];
  document.querySelectorAll('button').forEach(x=>{if(!(x.textContent.trim()||x.getAttribute('aria-label')))bad.push('button '+x.outerHTML.slice(0,60))});
  document.querySelectorAll('input:not([type=radio])').forEach(x=>{if(!(x.labels&&x.labels.length)&&!x.getAttribute('aria-label'))bad.push('input '+x.id)});
  document.querySelectorAll('input[type=radio]').forEach(x=>{if(!(x.labels&&x.labels.length))bad.push('radio '+x.value)});
  document.querySelectorAll('img').forEach(x=>{if(!x.hasAttribute('alt'))bad.push('img')});
  return{bad,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang}});
  ok(`a11y basics on ${label}: named controls, labelled inputs, one h1, html lang`,r.bad.length===0&&r.h1===1&&r.lang==='en');if(r.bad.length)console.log(r.bad)};
const noScroll=pg=>pg.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);

// ---- onboarding and profile ----
let pg=await open();await pg.goto(URLP);await pg.waitForSelector('h1');
ok('fresh start shows the welcome screen',(await pg.textContent('h1')).includes('Every language'));
await audit(pg,'welcome');
await next(pg);ok('the second step states the promise to grown-ups',(await pg.textContent('h1')).includes('promise'));await audit(pg,'promise');
await toName(pg);await audit(pg,'name step');
await next(pg);ok('empty name shows a friendly error and stays on the name step',(await pg.textContent('#err')).includes('first name')&&await pg.locator('#nm').isVisible());
await pg.fill('#nm','A'.repeat(21));await next(pg);ok('over-long name is rejected with a reason',(await pg.textContent('#err')).includes('20')&&await pg.locator('#nm').isVisible());
await pg.fill('#nm','Mira');await next(pg);await pg.waitForSelector('.choices');await audit(pg,'age step');
await pg.click('[data-act=ob-back]');ok('going back keeps what was typed',await pg.inputValue('#nm')==='Mira');await next(pg);await next(pg);await pg.waitForSelector('.worlds');await audit(pg,'world step');
await pg.click('[data-act=ob-back]');await pg.click('[data-act=ob-back]');
await create(pg,'Mira','తెలుగు');await pg.waitForSelector('.tile');
ok('home greets the child by name',(await pg.textContent('h1')).includes('Hello, Mira'));
ok('Telugu shows all 52 letters in 4 groups',await pg.locator('.tile').count()===52&&await pg.locator('.section h2').filter({hasText:'Vowels'}).count()>=1);
ok('letter tiles are Telugu-tagged',await pg.locator('.tile-glyph').first().getAttribute('lang')==='te');
await audit(pg,'home');
await pg.reload();await pg.waitForSelector('.tile');ok('reload keeps the profile and returns to home',(await pg.textContent('h1')).includes('Hello, Mira'));

// ---- discover and audio honesty ----
await pg.locator('.tile').first().click();await pg.waitForSelector('.glyph');
ok('opening a letter shows it large with its language tag',(await pg.textContent('.glyph'))==='అ'&&await pg.locator('.glyph').getAttribute('lang')==='te');
await pg.click('[data-act=speak]');await pg.waitForFunction(()=>(document.querySelector('#audioFb')?.textContent||'').length>10,null,{timeout:5000}).catch(()=>{});ok('Listen always gives an honest audio message',(await pg.textContent('#audioFb')).length>10);
await audit(pg,'discover');

// ---- trace: empty check, failed attempt schedules revision ----
await pg.click('[data-act=stage][data-s="1"]');await pg.waitForSelector('#ink');
ok('canvas is sized for the screen',await pg.evaluate(()=>document.querySelector('#ink').width>200));
await pg.click('[data-act=check]');ok('checking an empty canvas asks the child to draw first',(await pg.textContent('#fb')).includes('Draw the letter first'));
await stroke(pg,[[.05,.05],[.1,.05]]);await pg.click('[data-act=check]');
ok('a tiny scribble is not marked correct (gentle message)',/Nice start|Good effort/.test(await pg.textContent('#fb')));
const s1=await st(pg);ok('the miss is recorded and the letter is due today',s1.progress[s1.active].te['అ'].tried===1&&s1.progress[s1.active].te['అ'].b===0);
await audit(pg,'trace');
await pg.click('[data-go=home]');await pg.waitForSelector('.tile');
ok('home offers revision for the missed letter',await pg.locator('[data-act=revise]').count()===1);
await pg.click('[data-act=revise]');await pg.waitForSelector('#ink');
ok('revision opens the From-memory stage',(await pg.locator('.stage[aria-current=step]').textContent()).includes('4.'));

// ---- full mastery journey in English (letter I: straight lines, no invented stroke data) ----
// The bundled literacy font draws capital I with a top and bottom bar, so a faithful copy has three lines.
const writeI=async pg=>{await stroke(pg,[[.5,.28],[.5,.72]]);await stroke(pg,[[.41,.285],[.59,.285]]);await stroke(pg,[[.41,.715],[.59,.715]])};
await pg.click('[data-go=home]');await pg.locator('.chip',{hasText:'English'}).click();await pg.waitForSelector('.tile[aria-label^="Letter I"]');
ok('English shows 52 letters',await pg.locator('.tile').count()===52);
await pg.locator('.tile[aria-label^="Letter I"]').first().click();await pg.click('[data-act=stage][data-s="1"]');
await writeI(pg);await pg.click('[data-act=check]');
ok('tracing the letter passes with encouragement',(await pg.textContent('#fb')).includes('Lovely work'));
await pg.click('#after [data-act=stage]');await writeI(pg);await pg.click('[data-act=check]');
ok('guided writing passes',(await pg.textContent('#fb')).includes('Lovely work'));
for(let k=0;k<2;k++){await pg.click('[data-act=stage][data-s="3"]');await pg.click('[data-act=reveal]');
  ok(`memory attempt ${k+1}: reveal without writing asks to write first`,(await pg.textContent('#fb')).includes('Write the letter first'));
  await writeI(pg);await pg.click('[data-act=reveal]');await pg.click('[data-act=yes]')}
const s2=await st(pg),ri=s2.progress[s2.active].en['I'];
ok('mastery recorded only after trace + guided + two memory writes',ri.tp===1&&ri.gp===1&&ri.i===2);
await pg.click('[data-go=home]');await pg.waitForSelector('.tile');
ok('the mastered letter shows as mastered and a badge is earned',await pg.locator('.tile[data-state=mastered]').count()===1&&(await pg.textContent('.badges')).includes('Mastered one'));

// ---- Arabic is first class ----
await pg.locator('.chip',{hasText:'العربية'}).click();await pg.waitForSelector('.tile');
ok('Arabic shows 28 letters laid out right to left',await pg.locator('.tile').count()===28&&await pg.locator('.tiles').first().getAttribute('dir')==='rtl');
await pg.locator('.tile').first().click();await pg.waitForSelector('.glyph');
ok('Arabic glyph is tagged ar and rtl',await pg.locator('.glyph').getAttribute('lang')==='ar'&&await pg.evaluate(()=>getComputedStyle(document.querySelector('.glyph')).direction)==='rtl');
await pg.click('[data-go=home]');await pg.locator('.chip',{hasText:'हिन्दी'}).click();await pg.waitForSelector('.tile');
ok('Hindi shows 46 letters',await pg.locator('.tile').count()===46);

// ---- games ----
await pg.click('.tab[data-go=play]');await pg.waitForSelector('.games');
await pg.locator('.chip',{hasText:'తెలుగు'}).click();await pg.waitForSelector('.games');
await pg.click('[data-act=game][data-g=missing]');await pg.waitForSelector('.gap-word, .seq');
const ans=await pg.evaluate(()=>window.__t.game().q.ans),wrong=await pg.evaluate(()=>window.__t.game().q.opts.find(o=>o!==window.__t.game().q.ans));
await pg.locator(`.opt[data-o="${wrong}"]`).click();ok('wrong answer gets a gentle hint, no penalty',(await pg.textContent('.feedback')).includes('Not that one'));
await pg.locator(`.opt[data-o="${ans}"]`).click();ok('correct answer is celebrated and the gap is filled',(await pg.textContent('.feedback')).includes('Yes')&&await pg.locator('.gap').count()===0);
await pg.click('[data-act=again]');await pg.waitForSelector('.gap-word, .seq');
const ans2=await pg.evaluate(()=>window.__t.game().q.ans);await pg.locator(`.opt[data-o="${ans2}"]`).click();
ok('first-try correct answers score',(await pg.textContent('.caption')).includes('1 of 2'));
const s3=await st(pg);const recs=Object.values(s3.progress[s3.active].te);ok('only the first-try answer counts as recognised, and games never trace, guide or master a letter',recs.reduce((n,r)=>n+(r.rg||0),0)===1&&recs.every(r=>!r.tp&&!r.gp&&!r.i));
await audit(pg,'game');
await pg.click('[data-act=games]');await pg.click('[data-act=game][data-g=pairs]');await pg.waitForSelector('.cardface');
ok('5–6 age group gets 4 pairs (8 cards)',await pg.locator('.cardface').count()===8);
const deck=await pg.evaluate(()=>window.__t.game().m.deck.map(c=>c.ch));const a0=deck.findIndex((c,i)=>i!==0&&c!==deck[0]);
await pg.locator('.cardface').nth(0).click();await pg.locator('.cardface').nth(a0).click();
ok('two different cards turn face up',await pg.locator('.cardface[data-up="1"]').count()===2);
await T(1200);ok('a miss turns both cards back over by themselves',await pg.locator('.cardface[data-up="1"]').count()===0);
const seen=new Set();for(let i=0;i<deck.length;i++){if(seen.has(deck[i]))continue;seen.add(deck[i]);const j=deck.findIndex((c,k)=>k>i&&c===deck[i]);await pg.locator('.cardface').nth(i).click();await pg.locator('.cardface').nth(j).click()}
ok('matching every pair finishes the game',(await pg.textContent('#fb')).includes('found every pair')&&await pg.locator('.cardface[data-done="1"]').count()===8);
await pg.click('[data-act=games]');await pg.click('[data-act=game][data-g=listen]');await pg.waitForSelector('h1');
ok('Listen and find either plays with a real voice or says honestly there is none',await pg.locator('.notice').count()===1||await pg.locator('.opt').count()===4);

// ---- parent gate and dashboard ----
await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');
ok('Grown-ups tab asks a question first',await pg.locator('#gateForm').isVisible());
await pg.fill('#ga','1');await pg.click('#gateForm [type=submit]');ok('wrong gate answer keeps the area closed',(await pg.textContent('#gerr')).includes('Not quite')&&await pg.locator('#gateForm').isVisible());
const q=(await pg.textContent('label[for=ga]')).match(/(\d+) \+ (\d+)/);await pg.fill('#ga',String(+q[1]+ +q[2]));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('.meter');
ok('right answer opens the dashboard',(await pg.textContent('h1')).includes('Grown-ups'));
await pg.locator('label.chip:has(input[name=pl])',{hasText:'తెలుగు'}).click();await pg.waitForSelector('.meter'); // parent page also lists interface-language chips
const meters=await pg.$$eval('.meter',m=>m.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
ok('Telugu progress separates introduced, recognised, traced, guided, memory, mastered',meters.length===6&&meters[0].includes('Introduced')&&meters[0].includes('1/52')&&meters[1].includes('1/52')&&meters[5].includes('0/52'));
await audit(pg,'parent');
await pg.click('.tab[data-go=home]');await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');ok('leaving the parent area locks it again',await pg.locator('#gateForm').count()===1);
const unlock=async()=>{const m=(await pg.textContent('label[for=ga]')).match(/(\d+) \+ (\d+)/);await pg.fill('#ga',String(+m[1]+ +m[2]));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('.meter')};
await unlock();

// ---- second child, isolation, export, delete, theme ----
await pg.click('[data-go=add]');await pg.waitForSelector('#setup');ok('adding a child reuses the setup form',(await pg.textContent('h1')).includes('Add a child'));
await create(pg,'Ravi','తెలుగు');await pg.waitForSelector('.tile');
ok('the new child starts fresh',(await pg.textContent('h1')).includes('Hello, Ravi')&&await pg.locator('.tile[data-state=started],.tile[data-state=mastered]').count()===0);
await pg.click('.tab[data-go=parent]');await unlock();
ok("Ravi's dashboard shows none of Mira's progress",(await pg.$$eval('.meter',m=>m[0].textContent)).includes('0/52'));
await pg.locator('.chip',{hasText:'Mira'}).click();await pg.waitForSelector('.meter');
const dl=pg.waitForEvent('download');await pg.click('[data-act=export]');const d=await dl;const fs=require('fs');const json=JSON.parse(fs.readFileSync(await d.path(),'utf8'));
ok('export is a readable file with only the selected child',json.app==='ABC LY'&&json.profile.name==='Mira'&&JSON.stringify(json).indexOf('Ravi')===-1&&d.suggestedFilename()==='abcly-Mira.json');
await pg.click('[data-act=askdel]');ok('delete asks for confirmation first',await pg.locator('[role=alertdialog]').count()===1&&(await st(pg)).profiles.length===2);
await pg.click('[data-act=cancel]');ok('keeping the child changes nothing',(await st(pg)).profiles.length===2);
await pg.click('[data-act=askdel]');await pg.click('[role=alertdialog] [data-act=del]');await pg.waitForSelector('.meter');
const s4=await st(pg);ok("deleting removes that child's progress from the device",s4.profiles.length===1&&s4.profiles[0].name==='Ravi'&&Object.keys(s4.progress).length===1);
await pg.locator('.chip',{hasText:'Dark'}).click();ok('dark theme applies at once',await pg.evaluate(()=>document.documentElement.dataset.theme)==='dark');
await pg.reload();await pg.waitForSelector('#gateForm');ok('theme and profile survive a reload',await pg.evaluate(()=>document.documentElement.dataset.theme)==='dark'&&(await st(pg)).profiles.length===1);
await pg.close();

// ---- layouts ----
for(const w of [360,820,1280]){pg=await open({viewport:{width:w,height:900}});await pg.goto(URLP);await pg.waitForSelector('#setup');
  ok(`${w}px welcome: no sideways scroll`,await noScroll(pg));await create(pg,'Kiran','తెలుగు');await pg.waitForSelector('.tile');
  ok(`${w}px home: no sideways scroll`,await noScroll(pg));
  const small=await pg.evaluate(()=>[...document.querySelectorAll('.tile,.tab,.btn:not(.btn--parent),.go-card,.starpill,.lang-chip>span,.next-sticker')].filter(e=>{const r=e.getBoundingClientRect();return r.height<55.5||r.width<55.5}).length);ok(`${w}px home: every child control is at least 56 px`,small===0);
  await pg.locator('.tile').first().click();await pg.click('[data-act=stage][data-s="1"]');await pg.waitForSelector('#ink');
  ok(`${w}px writing screen: no sideways scroll`,await noScroll(pg));
  const box=await pg.locator('#box').boundingBox();ok(`${w}px writing box is square and ${w>=820?'large':'fits the screen'}`,Math.abs(box.width-box.height)<2&&box.width>=Math.min(300,w-48));
  await pg.click('[data-go=home]');await pg.click('.tab[data-go=play]');await pg.waitForSelector('.games');ok(`${w}px games: no sideways scroll`,await noScroll(pg));await pg.context().close()}

// ---- older saved progress is adopted ----
pg=await open({},()=>{if(!localStorage.getItem('abcly:v2')&&!localStorage.getItem('abcly:v1'))localStorage.setItem('abcly:v1',JSON.stringify({te:{"అ":{seen:1,tp:1,gp:1,i:2,tried:3}}}))});
await pg.goto(URLP);await pg.waitForSelector('#setup');await create(pg,'Asha','తెలుగు');await pg.waitForSelector('.tile');
ok('progress saved by the first prototype is kept for the first child',await pg.locator('.tile[data-state=mastered]').count()===1);
ok('the old save is left in place as a backup',await pg.evaluate(()=>!!localStorage.getItem('abcly:v1')));await pg.context().close();

// ---- content failure: error state and recovery ----
pg=await open();await pg.route('**/content/*.json',r=>r.abort());await pg.goto(URLP);await pg.waitForSelector('[data-act=retry]');
ok('when lessons cannot load, a friendly error with a retry button appears',(await pg.textContent('h1')).includes('couldn’t load'));
await pg.unroute('**/content/*.json');await pg.click('[data-act=retry]');await pg.waitForSelector('#setup');ok('retry recovers without reloading the page',await pg.locator('#setup').isVisible());await pg.context().close();

ok('no page or console errors in any journey',errs.length===0);if(errs.length)console.log(errs.slice(0,5));
console.log(`\n${pass} passed, ${fail} failed`);await b.close();srv.server.close();process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
