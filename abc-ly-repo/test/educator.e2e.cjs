// The educator content tool in a real browser: author an inventory, submit, second-person approval, version on edit,
// export/import with integrity, tampering refused. The Tamil text typed here is a SYNTHETIC FIXTURE that exists only inside this
// test and the browser's temporary storage. It is never written to content/ and says nothing about how Tamil should be taught.
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(process.env.PLAYWRIGHT_PATH||'/home/claude/.npm-global/lib/node_modules/playwright'))}
let pass=0,fail=0;const ok=(n,c,d)=>{(c?pass++:fail++);console.log((c?'PASS ':'FAIL ')+n+(!c&&d?'\n     '+JSON.stringify(d).slice(0,400):''))};
(async()=>{
const fs=require('fs');const {startServer}=await import('../scripts/serve.mjs');const srv=await startServer(0),b=await chromium.launch(),errs=[];
const open=async(w=1100)=>{const ctx=await b.newContext({viewport:{width:w,height:900},acceptDownloads:true,serviceWorkers:'block'}),pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  pg.external=[];pg.on('request',r=>{if(!/^(data|blob):/.test(r.url())&&!r.url().startsWith(srv.url))pg.external.push(r.url())});await pg.goto(srv.url+'/web/educator.html');await pg.waitForSelector('body[data-ready]');return pg};
let pg=await open();
ok('every catalog language can be assigned, listed by native name',await pg.locator('#lg option').count()===107&&(await pg.locator('#lg option[value=te]').textContent()).includes('తెలుగు'));
await pg.selectOption('#lg','ta');ok('choosing a language shows its script and direction from the catalog',(await pg.textContent('#langnote')).includes('Taml')&&(await pg.textContent('#langnote')).includes('left to right'));
ok('an empty inventory lists what is missing and cannot be submitted',(await pg.textContent('#problems')).includes('empty')&&(await pg.textContent('#problems')).includes('source'));
await pg.fill('#au','Fixture Author');await pg.click('#submit');ok('submitting an empty inventory is refused with reasons',(await pg.textContent('#err')).includes('empty')&&(await pg.textContent('#f-status'))==='draft');
await pg.fill('#st','Fixture reader');await pg.fill('#sp','Fixture board');await pg.fill('#ar','Fixture Reviewer');await pg.dispatchEvent('#ar','change');
await pg.click('#addgroup');await pg.fill('#gt0','Vowels');await pg.fill('#go0','Recognise each vowel');await pg.dispatchEvent('#go0','change');
await pg.click('[data-act=addchar]');await pg.fill('[aria-label="Character 1"]','அ');await pg.dispatchEvent('[aria-label="Character 1"]','change');
await pg.selectOption('[aria-label="Kind of character 1"]','vowel');
await pg.click('[data-act=addchar]');await pg.fill('[aria-label="Character 2"]','க்ஷ');await pg.dispatchEvent('[aria-label="Character 2"]','change');
ok('a character made of several code points is flagged until its parts are listed',(await pg.textContent('#problems')).includes('components'));
await pg.selectOption('[aria-label="Kind of character 2"]','conjunct');await pg.fill('[aria-label="Parts of character 2"]','க ் ஷ');await pg.dispatchEvent('[aria-label="Parts of character 2"]','change');
ok('once complete, the check finds no problems',(await pg.textContent('#problems')).includes('No problems found'),await pg.textContent('#problems'));
ok('characters are marked with their language and direction',await pg.locator('[aria-label="Character 1"][lang=ta][dir=ltr]').count()===1);
await pg.fill('#au','AI model');await pg.click('#submit');ok('an AI name cannot submit',(await pg.textContent('#err')).includes('AI'));
await pg.fill('#au','Fixture Author');await pg.click('#submit');ok('submitting moves it to review and locks editing',(await pg.textContent('#f-status'))==='in-review'&&await pg.locator('#st').isDisabled()&&await pg.locator('#addgroup').isDisabled());
await pg.fill('#rv','fixture author');await pg.check('#qual');await pg.click('#approve');ok('the author cannot approve their own inventory',(await pg.textContent('#err')).includes('different person')&&(await pg.textContent('#f-status'))==='in-review');
await pg.fill('#rv','Someone Else');await pg.click('#approve');ok('only the assigned reviewer can approve',(await pg.textContent('#err')).includes('assigned to Fixture Reviewer'));
await pg.fill('#rv','Fixture Reviewer');await pg.uncheck('#qual');await pg.click('#approve');ok('approval needs the reviewer to confirm they checked the source',(await pg.textContent('#err')).includes('Confirm'));
await pg.fill('#note','');await pg.click('#changes');ok('asking for changes needs a note',(await pg.textContent('#err')).includes('what needs to change'));
await pg.fill('#note','Fixture: recheck the second character');await pg.click('#changes');ok('asking for changes returns it to draft and records why',(await pg.textContent('#f-status'))==='draft'&&(await pg.textContent('#history')).includes('recheck'));
await pg.click('#submit');await pg.check('#qual');await pg.click('#approve');
ok('a different, assigned reviewer approves; status, reviewer and history show it',(await pg.textContent('#f-status'))==='approved'&&(await pg.textContent('#facts')).includes('Fixture Reviewer')&&(await pg.textContent('#history')).includes('approved by Fixture Reviewer'));
const dl=pg.waitForEvent('download');await pg.click('#dl');const file=await dl;const text=fs.readFileSync(await file.path(),'utf8'),json=JSON.parse(text);
ok('the download is named for language, version and status and carries an integrity value',file.suggestedFilename()==='inventory-ta-v1.approved.json'&&/^[0-9a-f]{64}$/.test(json.integrity)&&json.review.status==='approved');
await pg.click('#edit');ok('editing an approved inventory starts version 2 as a draft that needs a new review',(await pg.textContent('#f-version'))==='2'&&(await pg.textContent('#f-status'))==='draft');
await pg.reload();await pg.waitForSelector('body[data-ready]');ok('work survives a reload in this browser',await pg.locator('#gt0').inputValue()==='Vowels'&&(await pg.textContent('#f-version'))==='2');
await pg.context().close();
// a different browser opens the downloaded file; tampering is caught
pg=await open();await pg.click('summary');await pg.fill('#paste',text);await pg.click('#load');ok('the exported file opens elsewhere with its approval and passes the integrity check',(await pg.textContent('#f-status'))==='approved'&&(await pg.textContent('#ok')).includes('integrity check passed'),await pg.textContent('#loaderr'));
{const other=JSON.parse(text);delete other.integrity;other.review={status:'draft',author:'Someone',reviewer:'',date:'',hash:''};other.groups[0].title='Changed title';let msg='';pg.once('dialog',d=>{msg=d.message();d.dismiss()});
await pg.fill('#paste',JSON.stringify(other));await pg.click('#load');ok('opening a different file asks before replacing the saved draft, and declining changes nothing',/replaces your saved draft/.test(msg)&&(await pg.textContent('#f-status'))==='approved',{msg});}
const t=JSON.parse(text);t.groups[0].characters[0].ch='இ';await pg.fill('#paste',JSON.stringify(t));await pg.click('#load');ok('a file edited after approval is refused',(await pg.textContent('#loaderr')).includes('integrity'));
const forged=JSON.parse(text);forged.groups[0].characters.pop();delete forged.integrity;await pg.fill('#paste',JSON.stringify(forged));await pg.click('#load');ok('a file that claims approval but no longer matches is refused even without an integrity value',(await pg.textContent('#loaderr')).includes('not'));
await pg.fill('#paste','nonsense');await pg.click('#load');ok('nonsense is refused',(await pg.textContent('#loaderr')).includes('not valid JSON'));
ok('the tool made no network requests and had no script errors',pg.external.length===0&&errs.length===0,[pg.external,errs]);
await pg.context().close();
// phone width
pg=await open(360);await pg.click('#addgroup');await pg.click('[data-act=addchar]');
const over=await pg.evaluate(()=>({page:document.documentElement.scrollWidth>innerWidth+1}));ok('usable at 360px: the page does not scroll sideways',!over.page,over);await pg.context().close();
await b.close();srv.server.closeAllConnections();srv.server.close();
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.log('HARNESS ERROR',e.message);process.exit(1)});
