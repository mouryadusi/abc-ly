// Audio and Missing letter in a real browser, with a fake speech engine that records exactly what would be spoken, in which voice.
// Chromium only (not WKWebView); proves the app asks for the right content, not how a device voice pronounces it.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
const fs=require('fs');
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d!==undefined?'\n     '+JSON.stringify(d).slice(0,500):''))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const FAKE=voices=>`window.__spoken=[];window.__cancels=0;window.__voices=${JSON.stringify(voices)};
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>window.__voices,speak:u=>window.__spoken.push({text:u.text,lang:u.lang,voice:u.voice&&u.voice.lang}),cancel:()=>{window.__cancels++},addEventListener(){},removeEventListener(){}}});
window.SpeechSynthesisUtterance=function(t){this.text=t};`;
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
(async()=>{
const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0);const b=await chromium.launch();const errs=[];
const open=async(voices,lang,viewport={width:820,height:1100})=>{const ctx=await b.newContext({viewport,serviceWorkers:'block'});await ctx.addInitScript(FAKE(voices));const pg=await ctx.newPage();
  pg.on('pageerror',e=>errs.push(e.message));await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');const next=()=>pg.click('#setup [type=submit]');
  for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').click();await next();await pg.locator('.world-card',{hasText:lang}).click();await next();await pg.waitForSelector('.tile');return pg};
const spoken=pg=>pg.evaluate(()=>window.__spoken.slice()),clear=pg=>pg.evaluate(()=>{window.__spoken=[]});

// ---- Hindi lesson, Hindi voice installed ----
const HI=json('content/hi.json'),HW=json('content/words/hi.json').words,TE=json('content/te.json'),TW=json('content/words/te.json').words,AR=json('content/ar.json'),AW=json('content/words/ar.json').words,EW=json('content/words/en.json').words;
let pg=await open([{lang:'hi-IN',name:'Hindi'},{lang:'en-US',name:'English'}],'हिन्दी');
await pg.locator('.tile[data-c="क"]').click();await pg.waitForSelector('.glyph-card');
await pg.click('.glyph-btn');await wait(150);let s=await spoken(pg);
ok('tapping the Hindi letter speaks exactly that letter, in the Hindi voice',s.length===1&&s[0].text==='क'&&s[0].lang.startsWith('hi')&&s[0].voice.startsWith('hi'),s);
await clear(pg);await pg.click('[data-act=speaksound]',{force:true});await wait(150);s=await spoken(pg);
ok('the SOUND button never makes the voice read the letter name (no recording, so nothing is spoken)',s.length===0,s);
ok('the sound button explains why it is silent',/recorded sound/i.test(await pg.textContent('#audioFb')),await pg.textContent('#audioFb'));
ok('the sound button is marked unavailable for assistive technology',(await pg.getAttribute('[data-act=speaksound]','aria-disabled'))==='true');
await clear(pg);await pg.click('[data-act=speakword]');await wait(150);s=await spoken(pg);
ok('the word button speaks the example word for THIS letter, in Hindi',s.length===1&&s[0].text===HW['क'].word&&s[0].lang.startsWith('hi'),[s,HW['क']]);
await clear(pg);await pg.click('[data-act=speak]');await pg.click('[data-act=speak]');await wait(150);
ok('repeated taps cancel the earlier speech first (no overlap)',(await pg.evaluate(()=>window.__cancels))>=2);
await pg.evaluate(()=>{window.__cancels=0});await pg.click('[data-go=home]');await wait(100);
ok('leaving the lesson stops any speech',(await pg.evaluate(()=>window.__cancels))>=1);
// a different letter must not play the previous letter
await pg.locator('.tile[data-c="ख"]').click();await pg.waitForSelector('.glyph-card');await clear(pg);await pg.click('.glyph-btn');await wait(150);s=await spoken(pg);
ok('another letter speaks its own text, not the previous letter',s.length===1&&s[0].text==='ख',s);
await pg.context().close();

// ---- Hindi lesson but only an ENGLISH voice installed: no English fallback ----
pg=await open([{lang:'en-US',name:'English'}],'हिन्दी');await pg.locator('.tile[data-c="क"]').click();await pg.waitForSelector('.glyph-card');
await pg.click('.glyph-btn');await wait(150);s=await spoken(pg);
ok('with only an English voice installed, Hindi is NOT read aloud in English',s.length===0,s);
ok('the child/parent is told no Hindi voice exists',/No .* voice was found/i.test(await pg.textContent('#audioFb')),await pg.textContent('#audioFb'));
await pg.context().close();

// ---- Telugu and Arabic speak in their own voices ----
for(const [lang,L,ch,W,vl] of [['తెలుగు',TE,'క',TW,'te-IN'],['العربية',AR,'ب',AW,'ar-SA']]){
  pg=await open([{lang:vl,name:lang},{lang:'en-US',name:'English'}],lang);await pg.locator(`.tile[data-c="${ch}"]`).click();await pg.waitForSelector('.glyph-card');
  await pg.click('.glyph-btn');await wait(120);let a=await spoken(pg);await clear(pg);await pg.click('[data-act=speakword]');await wait(120);let w=await spoken(pg);
  ok(`${L.code}: letter and word are spoken with the ${L.code} voice and the right text`,a[0]?.text===ch&&a[0].voice===vl&&w[0]?.text===W[ch].word&&w[0].voice===vl,[a,w]);
  await pg.context().close();
}

// ---- Missing letter, Hindi ----
async function gameChecks(lang,L,W,vl,rounds=6){
  const pg=await open([{lang:vl,name:'v'}],lang);await pg.click('.tab[data-go=play]');await pg.click('[data-act=game][data-g=missing]');await pg.waitForSelector('.gap-word');
  const list=Object.entries(W).map(([c,w])=>({c,...w}));let good=0,total=0,problems=[];
  for(let i=0;i<rounds;i++){
    await pg.waitForSelector('.opts');
    const q=await pg.evaluate(()=>({dir:document.querySelector('.gap-word').dir,text:document.querySelector('.gap-text').textContent,pic:document.querySelector('.word-pic')?.textContent||'',opts:[...document.querySelectorAll('.opt')].map(o=>o.dataset.o)}));
    const rest=q.text.replace(/^\?/,'').replace(/‍/g,'');
    const match=list.find(w=>w.word.normalize('NFC').endsWith(rest)&&w.word.normalize('NFC')===w.c+rest&&(w.pic??'')===q.pic);
    total++;if(!match){problems.push({q,why:'no word in the list rebuilds from the shown part'});}else{
      if(!q.opts.includes(match.c))problems.push({q,why:'answer missing'});
      const wrongs=q.opts.filter(o=>o!==match.c);if(wrongs.some(o=>list.some(w=>w.word===o+rest)))problems.push({q,why:'wrong option makes a word'});
      // a wrong answer first, then the right one
      await pg.click(`.opt[data-o="${wrongs[0]}"]`);const miss=await pg.evaluate(()=>document.querySelector('.gap-text .gap')!==null);
      if(!miss)problems.push({q,why:'a wrong answer filled the gap'});
      await pg.evaluate(()=>{window.__spoken=[]});await pg.click(`.opt[data-o="${match.c}"]`);await wait(120);
      const done=await pg.evaluate(()=>document.querySelector('.gap-text').textContent);const sp=await spoken(pg);
      if(done.replace(/‍/g,'')!==match.word.normalize('NFC'))problems.push({q,why:'completed word differs',done});
      if(!(sp.length&&sp[0].text===match.word))problems.push({q,why:'the completed word was not spoken correctly',sp});else good++;
      await pg.click('[data-act=again]');await pg.waitForSelector('.opts');
    }
  }
  return {pg,good,total,problems};
}
for(const [lang,L,W,vl] of [['English',{code:'en'},EW,'en-US'],['हिन्दी',HI,HW,'hi-IN'],['తెలుగు',TE,TW,'te-IN'],['العربية',AR,AW,'ar-SA']]){
  const r=await gameChecks(lang,L,W,vl,5);
  ok(`${L.code}: every Missing letter question matches its word, has one right answer and speaks the finished word (${r.good}/${r.total})`,r.problems.length===0&&r.good===r.total,r.problems.slice(0,2));
  if(L.code==='ar'){ok('Arabic: the game is laid out right-to-left',await r.pg.evaluate(()=>document.querySelector('.gap-word, .seq').dir==='rtl'));}
  await r.pg.context().close();
}
// level 2: after five word questions the game moves on to the alphabet-order gap, with a clear question
{const r=await gameChecks('English',{code:'en'},EW,'en-US',5);const pg=r.pg;await pg.waitForSelector('.seq',{timeout:5000}).catch(()=>{});
 ok('after five word questions the game moves to alphabet order and says so',await pg.locator('.seq').count()===1&&/alphabet/i.test(await pg.textContent('main')),await pg.textContent('main'));await pg.context().close();}

// ---- family recordings are kept per kind: a recorded SOUND is played by the sound button, and a name recording is not reused for it ----
{const ctx=await b.newContext({viewport:{width:820,height:1100},serviceWorkers:'block',permissions:['microphone']});await ctx.addInitScript(FAKE([{lang:'hi-IN',name:'H'}]));
 const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(srv.url+'/web/index.html');await pg.waitForSelector('#setup');const next=()=>pg.click('#setup [type=submit]');
 for(let i=0;i<4&&!(await pg.locator('#nm').count());i++)await next();await pg.fill('#nm','Mira');await next();await pg.locator('.choice:has(input[value="5-6"])').click();await next();await pg.locator('.world-card',{hasText:'हिन्दी'}).click();await next();await pg.waitForSelector('.tile');
 await pg.evaluate(async()=>{const m=await import('/web/js/audio.js');await m.saveClip('hi','क',new Blob([new Uint8Array(2000)],{type:'audio/webm'}),'sound')});
 await pg.locator('.tile[data-c="क"]').click();await pg.waitForSelector('.glyph-card');
 ok('after a SOUND recording exists the sound button is available',(await pg.getAttribute('[data-act=speaksound]','aria-disabled'))===null);
 const hasName=await pg.evaluate(async()=>{const m=await import('/web/js/audio.js');return [m.hasClip('hi','क'),m.hasClip('hi','क','sound'),m.hasClip('hi','क','word')]});
 ok('recording keys are separate per kind (name, sound, word), the name key keeps its old format',JSON.stringify(hasName)==='[false,true,false]',hasName);
 await pg.click('.glyph-btn');await wait(150);const sp=await spoken(pg);
 ok('the letter-name button still uses the voice (a sound recording is not used for the name)',sp.length===1&&sp[0].text==='क',sp);
 await ctx.close();}
ok('no script errors',errs.length===0,errs);
await b.close();srv.close?.();console.log(`e2e audio: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
