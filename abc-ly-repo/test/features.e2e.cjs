// The newer journeys in a real browser: ages and daily plan, stars and stickers, the two new games, PIN,
// daily time limit, child edit, backup and restore, family voice recording, calm mode. Headless Chromium only;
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
const draw=async(pg,pts)=>{await pg.locator('#ink').scrollIntoViewIfNeeded();const bx=await pg.locator('#ink').boundingBox();await pg.mouse.move(bx.x+bx.width*pts[0][0],bx.y+bx.height*pts[0][1]);await pg.mouse.down();await pg.mouse.move(bx.x+bx.width*pts[1][0],bx.y+bx.height*pts[1][1],{steps:12});await pg.mouse.up()};
const writeI=async pg=>{await draw(pg,[[.5,.28],[.5,.72]]);await draw(pg,[[.41,.285],[.59,.285]]);await draw(pg,[[.41,.715],[.59,.715]])};

// ---- age plan, stars and stickers ----
let pg=await open();await setup(pg,'Mira',{age:'3-4'});
ok('a 3–4 year old gets one new letter a day',(await pg.textContent('.plan')).includes('0 of 1'));
ok('stages beyond the age plan stay available but are marked as extra',await (async()=>{await pg.locator('.tile').first().click();await pg.waitForSelector('.stage');const n=await pg.locator('.stage[data-extra]').count();await pg.click('[data-go=home]');return n===2})());
await pg.locator('.tile[data-c="I"]').click();await pg.click('.stage[data-s="1"]');await writeI(pg);await pg.click('[data-act=check]');
ok('passing a trace earns one star and unlocks the first sticker',(await pg.textContent('.starpill b'))==='1'&&await pg.locator('.unlock').count()===1&&await pg.locator('.lesson-stars .stars3[data-n="1"]').count()===1);
await pg.click('[data-act=check]');ok('checking the same work again earns nothing extra',(await pg.textContent('.starpill b'))==='1');
await pg.click('.unlock');await pg.waitForSelector('.stickers');
ok('the sticker book shows exactly the earned sticker as open',await pg.locator('.sticker-slot[data-open="1"]').count()===1&&await pg.locator('.sticker-slot').count()===12);
await pg.click('[data-go=home]');await pg.waitForSelector('.plan');
ok('today’s plan ticks off the new letter',(await pg.textContent('.plan')).includes('1 of 1')&&await pg.locator('.plan li[data-done="1"]').count()===1);

// ---- bubble pop and letter order ----
await pg.click('.tab[data-go=play]');await pg.click('[data-act=game][data-g=pop]');await pg.waitForSelector('.bubble-btn');
let q=await pg.evaluate(()=>{const q=window.__t.game().q;return{ans:q.ans,items:q.items}});
ok('age 3–4 gets six bubbles with two to find',q.items.length===6&&q.items.filter(c=>c===q.ans).length===2);
await pg.locator('.bubble-btn').nth(q.items.findIndex(c=>c!==q.ans)).click();ok('a wrong bubble stays and gets a gentle hint',(await pg.textContent('#fb'))===S_['play.pop.miss']&&await pg.locator('.bubble-btn.popped').count()===0);
for(const [i,c] of q.items.entries())if(c===q.ans)await pg.locator('.bubble-btn').nth(i).click();
ok('popping every copy finishes the game',(await pg.textContent('#fb'))===S_['play.pop.done']&&await pg.locator('.bubble-btn.popped').count()===2);
await pg.click('[data-act=games]');await pg.click('[data-act=game][data-g=order]');await pg.waitForSelector('.slots');
q=await pg.evaluate(()=>{const q=window.__t.game().q;return{run:q.run,tiles:q.tiles}});
ok('letter order starts unsolved with three letters at age 3–4',q.run.length===3&&q.tiles.join()!==q.run.join());
await pg.locator(`.opt[data-o="${q.run[2]}"]`).click();ok('an early letter is not placed',await pg.locator('.slots .filled').count()===0&&(await pg.textContent('#fb'))===S_['play.order.miss']);
for(const c of q.run)await pg.locator(`.opt[data-o="${c}"]`).click();
ok('the right order completes the game',await pg.locator('.slots .filled').count()===3&&(await pg.textContent('#fb'))===S_['play.order.done']);
await home(pg);ok('playing a game ticks off the day’s game step',await pg.locator('.plan li[data-done="1"]').count()===2);
let s=await st(pg);ok('games never trace, guide or master a letter',Object.values(s.progress[s.active].en).filter(r=>r.tp||r.gp||r.i).length===1);

// ---- child edit ----
await unlock(pg);await pg.click('.edit-child summary');await pg.fill('#ename','   ');await pg.click('#editForm [type=submit]');
ok('an empty new name is refused',(await pg.textContent('#editErr')).length>0&&(await st(pg)).profiles[0].name==='Mira');
await pg.fill('#ename','Meera');await pg.locator('#editForm label.chip:has(input[name=eage][value="7-8"])').click();await pg.locator('#editForm label.chip:has(input[name=ebuddy][value="leaf"])').click();await pg.click('#editForm [type=submit]');await pg.waitForSelector('.edit-child[open]');
s=await st(pg);ok('name, age and colour can be changed and progress stays',s.profiles[0].name==='Meera'&&s.profiles[0].age==='7-8'&&s.profiles[0].buddy==='leaf'&&s.progress[s.active].en.I.tp===1);

// ---- calm mode and word pictures ----
await pg.locator('.switch:has(input[name=calm])').click();await pg.locator('.switch:has(input[name=words])').click();
ok('calm mode is applied to the page',await pg.evaluate(()=>document.documentElement.dataset.calm)==='1');
await home(pg);await pg.locator('.tile[data-c="A"]').click();await pg.waitForSelector('.glyph');
ok('with word pictures off, no example word is shown',await pg.locator('.word').count()===0);
await pg.click('.stage[data-s="1"]');await pg.click('[data-go=home]');
await pg.locator('.tile[data-c="I"]').click();await pg.click('.stage[data-s="2"]');await writeI(pg);await pg.waitForFunction(()=>!document.querySelector('.confetti'));await pg.click('[data-act=check]');
ok('calm mode shows no confetti on success',await pg.locator('#fb.ok').count()===1&&await pg.locator('.confetti').count()===0,await pg.locator('.confetti').count());
await pg.click('[data-go=home]');await unlock(pg);await pg.locator('.switch:has(input[name=calm])').click();await pg.locator('.switch:has(input[name=words])').click();
await home(pg);await pg.locator('.tile[data-c="A"]').click();ok('words come back with a picture and a spoken button',(await pg.textContent('.word'))==='Apple'&&await pg.locator('[data-act=speakword]').count()===1);
await pg.click('[data-go=home]');

// ---- family voice recording ----
await unlock(pg);await pg.click('[data-act=voiceopen]');
await pg.locator('.voice-grid [data-c="A"]').click();await pg.click('[data-act=record]');await pg.waitForSelector('.btn.recording');await wait(700);await pg.click('[data-act=record]');
await pg.waitForFunction(m=>document.querySelector('#voiceFb')?.textContent===m,S_['voice.saved']);
const size=()=>pg.evaluate(()=>new Promise(ok=>{const r=indexedDB.open('abcly-voice',1);r.onsuccess=()=>{const t=r.result.transaction('clips').objectStore('clips').getAll();t.onsuccess=()=>{ok(t.result.map(b=>b.size));r.result.close()}}}));
let clips=await size();ok('a recording is saved on the device',clips.length===1&&clips[0]>500,clips);
ok('the letter is marked as recorded',await pg.locator('.voice-grid [data-c="A"][data-has="1"]').count()===1);
await pg.click('[data-act=vplay]');await wait(400);ok('the recording plays back without a policy or playback error',(await pg.textContent('#voiceFb'))===S_['voice.saved']&&errs.length===0,errs);
await home(pg);await pg.locator('.tile[data-c="A"]').click();await pg.click('.glyph-card [data-act=speak]:not(.glyph-btn)');
ok('the lesson uses the family recording first, and says so',(await pg.textContent('#audioFb'))===S_['audio.recording']);
await pg.click('[data-go=home]');await unlock(pg);await pg.click('[data-act=voiceopen]');
for(const c of ['B','C','D']){await pg.locator(`.voice-grid [data-c="${c}"]`).click();await pg.click('[data-act=record]');await pg.waitForSelector('.btn.recording');await wait(350);await pg.click('[data-act=record]');await pg.waitForSelector(`.voice-grid [data-c="${c}"][data-has="1"]`)}
await pg.click('.tab[data-go=play]');await pg.click('[data-act=game][data-g=listen]');await pg.waitForSelector('h1');
ok('with four recordings in a group, Listen and find can be played',await pg.locator('.opt').count()===4);
await pg.click('[data-act=hear]');ok('and it plays a family recording',(await pg.textContent('#audioFb'))===S_['audio.recording']);
await unlock(pg);await pg.click('[data-act=voiceopen]');await pg.locator('.voice-grid [data-c="D"]').click();await pg.click('[data-act=vdelete]');await pg.waitForSelector('.voice-grid [data-c="D"][data-has="0"]');
ok('a recording can be deleted',(await size()).length===3);

// ---- backup, erase, restore ----
const dl=pg.waitForEvent('download');await pg.click('[data-act=export]');const file=await (await dl).path();const before=(await st(pg));
await pg.click('[data-act=askerase]');await pg.click('[role=alertdialog] [data-act=erase-all]');await pg.waitForSelector('#setup');
await pg.waitForFunction(()=>true);await wait(300);
ok('erasing the device removes profiles and recordings',(await st(pg)).profiles.length===0&&(await size()).length===0);
await setup(pg,'Temp');await unlock(pg);
const restore=async(name,body)=>{await pg.locator('input[name=import]').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(body)});await pg.waitForFunction(()=>document.querySelector('#importFb').textContent.length>0)};
await restore('bad.json','{"app":"other"}');ok('a file that is not an ABC LY backup is refused',(await pg.textContent('#importFb'))===S_['err.import.file']&&(await st(pg)).profiles.length===1);
await restore('child.json',fs.readFileSync(file,'utf8'));s=await st(pg);const back=s.profiles.find(p=>p.name==='Meera');
ok('a downloaded child file restores the child and their progress',!!back&&back.age==='7-8'&&JSON.stringify(s.progress[back.id])===JSON.stringify(before.progress[before.active]),s.profiles);
const hostile={app:'ABC LY',exportVersion:2,profile:{name:'Zed',age:'<img src=x onerror=window.__x=1>',language:'__proto__',buddy:'"><script>'},progress:{en:{A:{seen:1,tries:'<b>',due:-4},'<img>':{seen:1}},__proto__:{x:1}},activity:{'<x>':{sec:5}}};
await restore('hostile.json',JSON.stringify(hostile));s=await st(pg);const zed=s.profiles.find(p=>p.name==='Zed');
ok('an edited file cannot inject markup or unknown fields',!!zed&&zed.age==='5-6'&&zed.language==='en'&&Object.keys(s.progress[zed.id].en).join()==='A'&&s.progress[zed.id].en.A.tried===0&&!JSON.stringify(s).includes('<')&&await pg.evaluate(()=>window.__x===undefined),zed);

// ---- PIN ----
await pg.fill('#pin1','12a4');await pg.click('#pinForm [type=submit]');await pg.waitForFunction(()=>document.querySelector('#pinErr').textContent);ok('a PIN must be 4 to 6 digits',(await pg.textContent('#pinErr'))===S_['ctl.pinBad']);
await pg.fill('#pin1','2468');await pg.click('#pinForm [type=submit]');await pg.waitForSelector('[data-act=pinoff]');
const raw=await pg.evaluate(()=>localStorage.getItem('abcly:v2'));ok('the PIN is stored only as a salted hash',!/(^|[^0-9a-f])2468([^0-9a-f]|$)/.test(raw)&&JSON.parse(raw).lock.hash.length===64&&JSON.parse(raw).lock.salt.length===32);
await home(pg);await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');
ok('the grown-ups area now asks for the PIN, hidden while typed',(await pg.textContent('label[for=ga]')).trim()===S_['gate.pin']&&await pg.getAttribute('#ga','type')==='password');
await pg.evaluate(()=>location.hash='#add');await pg.waitForSelector('#gateForm');ok('adding a child cannot skip the gate',await pg.locator('#setup').count()===0);
// Each answer redraws the form, so wait for the fresh one with its message before typing again.
for(let i=1;i<=5;i++){await pg.fill('#ga','0000');await pg.click('#gateForm [type=submit]');await pg.waitForFunction(()=>document.querySelector('#ga')?.value===''&&document.querySelector('#gerr')?.textContent)}
ok('five wrong tries pause the PIN',(await pg.textContent('#gerr'))===S_['gate.locked']);
await pg.fill('#ga','2468');await pg.click('#gateForm [type=submit]');await wait(500);ok('during the pause even the right PIN waits',await pg.locator('.meter').count()===0);
await pg.click('[data-act=forgot]');ok('a forgotten PIN starts a ten-minute wait instead of asking a sum',await pg.locator('#ga').count()===0&&(await st(pg)).lock.recoverAt>Date.now()+9*60000);
await pg.click('[data-act=recoverCancel]');await pg.click('[data-act=forgot]');ok('asking again does not restart or shorten the wait',await pg.locator('#ga').count()===0);
await pg.evaluate(()=>{const s=JSON.parse(localStorage.getItem('abcly:v2'));s.lock.recoverAt=Date.now()-1000;localStorage.setItem('abcly:v2',JSON.stringify(s))});
await pg.reload();await pg.waitForSelector('[data-act=forgot]');await pg.click('[data-act=forgot]');ok('after the wait, a harder sum is offered',/×/.test(await pg.textContent('label[for=ga]')));
await pg.fill('#ga',await sum(pg));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('.meter');ok('solving it opens the area and removes the old PIN',(await st(pg)).lock===null&&await pg.locator('#pinForm').count()===1);
await pg.click('[data-go=add]');await pg.waitForSelector('#nm');ok('from the open grown-ups area, adding a child starts at the name step',true);
await pg.context().close();

// ---- daily time limit, with a controlled clock ----
pg=await open({clock:true});await setup(pg,'Kiran');await unlock(pg);await pg.locator('label.chip:has(input[name=limit][value="10"])').click();await home(pg);
const used=async()=>{const s=await st(pg);return Object.values(s.activity?.[s.active]??{}).reduce((n,d)=>n+d.sec,0)};
await pg.clock.runFor(5*60_000);const idle=await used();ok('time does not count while nobody touches the screen',idle<=100,idle);
for(let m=0;m<12&&!(await pg.locator('.break').count());m++){await pg.clock.runFor(30_000);await pg.mouse.move(100+m,200);await pg.clock.runFor(30_000);await pg.mouse.move(120+m,220)}
ok('after the chosen minutes of practice the break screen appears',await pg.locator('.break').count()===1,await used());
await pg.evaluate(()=>location.hash='#play');await pg.waitForSelector('.break');ok('other learning screens lead back to the break',await pg.locator('.games').count()===0);
await pg.click('.break [data-go=parent]');await pg.waitForSelector('#gateForm');await pg.fill('#ga',await sum(pg));await pg.click('#gateForm [type=submit]');await pg.waitForSelector('[data-act=extra]');
await pg.click('[data-act=extra]');await home(pg);ok('a grown-up can give ten more minutes',await pg.locator('.tile').count()>0);
await pg.clock.runFor(24*3600_000);await pg.reload();await pg.waitForSelector('.tile');ok('the next day starts fresh',await pg.locator('.break').count()===0);
await pg.context().close();

// ---- ways round the grown-up gate ----
pg=await open();await setup(pg,'Noor');
await pg.goBack();await wait(500);ok('the Back button after setup cannot reopen setup and add a child',await pg.locator('#setup').count()===0&&(await st(pg)).profiles.length===1);
await pg.evaluate(()=>location.hash='#welcome');await wait(300);ok('nor can the setup address',await pg.locator('#setup').count()===0&&await pg.locator('.tile').count()>0);
// A slow microphone prompt: the grown-up leaves before it is answered.
await pg.evaluate(()=>{const real=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.__mics=[];
  navigator.mediaDevices.getUserMedia=async c=>{await new Promise(r=>setTimeout(r,800));const s=await real(c);window.__mics.push(s);return s}});
await unlock(pg);await pg.click('[data-act=voiceopen]');await pg.locator('.voice-grid [data-c="A"]').click();await pg.click('[data-act=record]');await pg.click('[data-act=record]').catch(()=>{});
await home(pg);await wait(1800);
ok('a microphone prompt answered late does not bring the grown-ups area back',await pg.locator('.panel').count()===0&&await pg.locator('.tile').count()>0);
const mic=await pg.evaluate(()=>({asked:window.__mics.length,live:window.__mics.flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length}));
ok('one request only, the microphone is released and nothing is saved',mic.asked===1&&mic.live===0&&(await pg.evaluate(()=>new Promise(ok=>{const r=indexedDB.open('abcly-voice',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips');r.onsuccess=()=>{const t=r.result.transaction('clips').objectStore('clips').count();t.onsuccess=()=>{ok(t.result);r.result.close()}}})))===0,mic);
// Leaving while a PIN is still being set or checked must not pull the screen back.
await unlock(pg);await pg.fill('#pin1','1357');await pg.evaluate(()=>{document.querySelector('#pinForm').requestSubmit();location.hash='#home'});await wait(1200);
ok('leaving while a PIN is being saved stays on the learning screen',await pg.locator('.panel').count()===0&&await pg.locator('.tile').count()>0);
await pg.click('.tab[data-go=parent]');await pg.waitForSelector('#gateForm');await pg.fill('#ga','0000');await pg.evaluate(()=>{document.querySelector('#gateForm').requestSubmit();location.hash='#home'});await wait(1200);
ok('leaving while a PIN is being checked stays on the learning screen',await pg.locator('#gateForm').count()===0&&await pg.locator('.tile').count()>0);
await pg.context().close();

// ---- saving unavailable ----
pg=await open();await pg.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}});await setup(pg,'Asha');
ok('if the device refuses to save, the app keeps working and says so',(await pg.textContent('main')).includes(S_['notice.saveFail']));await pg.context().close();

ok('no page or console errors in any journey',errs.length===0,errs.slice(0,5));
console.log(`\n${pass} passed, ${fail} failed`);await b.close();srv.server.close();process.exit(fail?1:0)})().catch(e=>{console.error('HARNESS ERROR',e.message);process.exit(2)});
