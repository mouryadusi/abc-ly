// Browser check of web/stroke-author.html. Run: node test/author.e2e.cjs (needs Playwright; not part of `npm test`).
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch(),pg=await b.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+n)};
await pg.goto('file://'+path.resolve(__dirname,'../web/stroke-author.html'));
const bx=await pg.locator('#cv').boundingBox();
const stroke=async(a,c)=>{await pg.mouse.move(bx.x+bx.width*a[0],bx.y+bx.height*a[1]);await pg.mouse.down();await pg.mouse.move(bx.x+bx.width*c[0],bx.y+bx.height*c[1],{steps:10});await pg.mouse.up()};
await stroke([.2,.3],[.7,.3]);await stroke([.5,.2],[.5,.8]);
t('two strokes counted',(await pg.textContent('#count')).startsWith('2'));
await pg.click('#exp');t('export refused without reference and reviewer',(await pg.inputValue('#out'))===''&&(await pg.textContent('#err')).includes('reference'));
await pg.fill('#ref','Fixture reference');await pg.fill('#by','Fixture reviewer');await pg.click('#exp');
const out=JSON.parse(await pg.inputValue('#out'));
t('export has authored source, ordered strokes and 24 points each',out.source.kind==='authored'&&out.strokes.length===2&&out.strokes[1].order===2&&out.strokes.every(s=>s.points.length===24));
await pg.click('#undo');t('undo removes last stroke',(await pg.textContent('#count')).startsWith('1'));
require('fs').writeFileSync('/tmp/author-export.json',JSON.stringify(out));
t('no page errors',errs.length===0);console.log(`${ok} passed, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
