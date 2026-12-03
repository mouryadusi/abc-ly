// Stroke templates + honest stroke evaluation. Coordinates live in a 100x100 box, y down.
// This checks stroke count, order, start point, direction and path adherence. It does NOT recognise characters.
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function resample(pts,n=32){
  const seg=[];let L=0;for(let i=1;i<pts.length;i++){const d=dist(pts[i-1],pts[i]);seg.push(d);L+=d}
  if(L===0) return Array.from({length:n},()=>pts[0].slice());
  const out=[];let i=0,acc=0;
  for(let k=0;k<n;k++){const t=L*k/(n-1);
    while(i<seg.length-1&&acc+seg[i]<t){acc+=seg[i];i++}
    const f=seg[i]===0?0:Math.min(1,Math.max(0,(t-acc)/seg[i]));
    out.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f]);}
  return out;
}
const meanDist=(a,b)=>a.reduce((s,p,i)=>s+dist(p,b[i]),0)/a.length;
export function validateStrokeSet(s){
  const e=[];
  if(!s||typeof s.char!=='string'||s.char!==s.char.normalize('NFC')||!s.char) e.push('char missing or not NFC');
  if(!['ltr','rtl'].includes(s?.writing)) e.push('writing must be ltr or rtl');
  if(!s?.source||!['authored','test-fixture'].includes(s.source.kind)) e.push('source.kind must be authored or test-fixture');
  const blank=v=>typeof v!=='string'||!v.trim();
  if(s?.source?.kind==='authored'&&(blank(s.source.reference)||blank(s.source.reviewedBy))) e.push('authored data needs source.reference and source.reviewedBy');
  if(!Array.isArray(s?.strokes)||!s.strokes.length) {e.push('no strokes');return e}
  s.strokes.forEach((st,i)=>{
    if(st.order!==i+1) e.push(`stroke ${i}: order must be ${i+1}`);
    if(!Array.isArray(st.points)||st.points.length<2) e.push(`stroke ${i}: needs at least 2 points`);
    else if(st.points.some(p=>p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>100))) e.push(`stroke ${i}: point outside 0..100`);
  });
  return e;
}
// Production data must be authored and reviewed; fixtures are for tests only.
export const isProductionReady=s=>validateStrokeSet(s).length===0&&s.source.kind==='authored';
// ---- Educator approval ----
// A set is shown to children only after a second person approves it. The approval records a fingerprint of
// exactly what was reviewed, so any later edit to the strokes, character or frame cancels the approval.
// The fingerprint detects accidental or careless edits. It is not a digital signature and cannot prove who
// reviewed anything; keep the educator's sign-off outside the code too.
export const REVIEW_STATES=['submitted','approved','changes-requested'];
// Where the model letter sat when the strokes were drawn. The app draws letters in this same frame.
export const GLYPH_FRAME={scale:0.62,weight:700};
// Strokes only line up with the model letter if they were drawn over the same font at the same size.
export const frameMatches=(s,lang)=>s?.frame?.font===lang.font&&s.frame.scale===GLYPH_FRAME.scale;
export function strokeHash(s){
  const text=JSON.stringify([s.char,s.writing,s.frame?.font??null,s.frame?.scale??null,s.source?.reference?.trim()??null,(s.strokes||[]).map(k=>[k.order,k.points])]);
  let a=0x811c9dc5,b=0x01000193^text.length;
  for(const byte of new TextEncoder().encode(text)){a=Math.imul(a^byte,0x01000193)>>>0;b=Math.imul(b^byte,0x5bd1e995)>>>0}
  return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0');
}
const filled=v=>typeof v==='string'&&!!v.trim();
const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
export function approvalErrors(s){
  const r=s?.review,e=[];
  if(!r) return ['no educator review recorded'];
  if(!REVIEW_STATES.includes(r.status)) e.push(`unknown review status "${r.status}"`);
  if(r.status!=='approved') e.push(`not approved (status: ${r.status})`);
  if(!filled(r.author)) e.push('review.author missing');
  if(!filled(r.reviewer)) e.push('review.reviewer missing');
  if(filled(r.author)&&filled(r.reviewer)&&same(r.author,r.reviewer)) e.push('the reviewer must be a different person from the author');
  if(filled(r.reviewer)&&filled(s.source?.reviewedBy)&&!same(r.reviewer,s.source.reviewedBy)) e.push('source.reviewedBy does not match review.reviewer');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(r.reviewedOn||'')) e.push('review.reviewedOn must be a date (YYYY-MM-DD)');
  if(r.contentHash!==strokeHash(s)) e.push('approval does not match the strokes (edited after review)');
  return e;
}
export const isApproved=s=>isProductionReady(s)&&approvalErrors(s).length===0;

export function evaluate(template,attempt,{startTol=15,pathTol=12}={}){
  const T=template.strokes.map(s=>resample(s.points));
  const A=attempt.filter(s=>s.length>=2).map(s=>resample(s));
  const countOk=A.length===T.length;
  const best=A.map(a=>{let bi=-1,bd=Infinity;T.forEach((t,j)=>{const d=Math.min(meanDist(a,t),meanDist(a,[...t].reverse()));if(d<bd){bd=d;bi=j}});return bi});
  const orderOk=countOk&&best.every((b,i)=>b===i);
  let startOk=null,dirOk=null,meanD=null;
  if(countOk){
    const rows=A.map((a,i)=>({fwd:meanDist(a,T[i]),rev:meanDist(a,[...T[i]].reverse()),start:dist(a[0],T[i][0])}));
    startOk=rows.every(r=>r.start<=startTol);dirOk=rows.every(r=>r.fwd<=r.rev);
    meanD=rows.reduce((s,r)=>s+r.fwd,0)/rows.length;
  }
  const adhOk=meanD!==null&&meanD<=pathTol;
  return{strokeCount:{ok:countOk,expected:T.length,got:A.length},order:{ok:orderOk},start:{ok:startOk},direction:{ok:dirOk},
   adherence:{ok:adhOk,meanDistance:meanD,tolerance:pathTol},
   pass:countOk&&orderOk&&startOk&&dirOk&&adhOk,
   recognition:{available:false,note:'Character recognition is not implemented; this only compares strokes with an authored template.'}};
}
