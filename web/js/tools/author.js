// Educator tool: record strokes over the same model letter the app shows, then a second person approves them.
// All rules come from src/engine/strokes.js and src/content/strokefile.js, so the tool and the app cannot disagree.
import { resample, strokeHash, validateStrokeSet, approvalErrors, frameMatches, GLYPH_FRAME } from '../../../src/engine/strokes.js';
import { validateStrokeFile } from '../../../src/content/strokefile.js';
import { drawStarts, replay } from '../strokedraw.js';

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'), W = cv.width;
const LANGS = {};
let strokes = [], cur = null, mode = 'author', loaded = null, stop = null;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const lang = () => LANGS[mode === 'review' && loaded ? loaded.code : $('lg').value];
const letter = () => (mode === 'review' ? loaded?.set.char : $('ch').value);
const shown = () => (mode === 'review' ? loaded?.set.strokes ?? [] : strokes.map((points, i) => ({ order: i + 1, points })));

function background() {
  const l = lang(), c = letter();
  g.clearRect(0, 0, W, W);
  if (!l || !c) return;
  g.save(); g.fillStyle = css('--ink'); g.globalAlpha = 0.14; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${GLYPH_FRAME.weight} ${W * GLYPH_FRAME.scale}px '${l.font}',sans-serif`; g.fillText(c, W / 2, W / 2); g.restore();
}
function draw() {
  stop?.(); stop = null; background();
  const all = [...shown(), ...(cur && cur.length > 1 ? [{ order: shown().length + 1, points: cur }] : [])];
  g.save(); g.strokeStyle = css('--primary'); g.lineWidth = W * 0.012; g.lineCap = g.lineJoin = 'round';
  for (const s of all) { g.beginPath(); s.points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W / 100, y * W / 100)); g.stroke(); }
  g.restore();
  if (all.length) drawStarts(g, W, { strokes: all }, css('--success'));
  const n = shown().length;
  $('count').textContent = `${n} stroke${n === 1 ? '' : 's'}`;
}
// Pen input is only possible while recording.
const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top].map(v => Math.min(100, Math.max(0, v / r.width * 100))); };
cv.addEventListener('pointerdown', e => { if (mode !== 'author' || (e.pointerType === 'mouse' && e.button !== 0)) return; cv.setPointerCapture(e.pointerId); cur = [pt(e)]; draw(); });
cv.addEventListener('pointermove', e => { if (cur) { cur.push(pt(e)); draw(); } });
for (const type of ['pointerup', 'pointercancel']) cv.addEventListener(type, () => {
  if (cur && cur.length > 1 && cur.some(p => p[0] !== cur[0][0] || p[1] !== cur[0][1])) strokes.push(resample(cur, 24).map(p => p.map(v => +v.toFixed(1))));
  cur = null; hideResult(); draw();
});

function hideResult() { $('result').hidden = true; $('out').value = ''; }
function publish(set, code, title, next) {
  const text = JSON.stringify(set, null, 1), a = $('dl');
  $('out').value = text; $('rtitle').textContent = title; $('rnext').textContent = next;
  URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = `strokes-${code}-${[...set.char].map(c => c.codePointAt(0).toString(16)).join('-')}.${set.review.status}.json`;
  $('result').hidden = false;
}
function setMode(m) {
  mode = m; cur = null; hideResult();
  $('author').hidden = m !== 'author'; $('review').hidden = m !== 'review';
  for (const [id, on] of [['tab-author', m === 'author'], ['tab-review', m === 'review']]) { $(id).setAttribute('aria-pressed', on); $(id).classList.toggle('btn--quiet', !on); }
  $('undo').hidden = $('clear').hidden = m !== 'author';
  ready();
}
async function ready() {
  const l = lang(), c = letter();
  if (l && c) try { await document.fonts.load(`${GLYPH_FRAME.weight} 100px '${l.font}'`, c); } catch { /* draw with the fallback */ }
  draw();
}
function fillLetters() {
  const l = LANGS[$('lg').value];
  $('ch').replaceChildren(...l.groups.map(gr => { const o = document.createElement('optgroup'); o.label = gr.title; o.append(...gr.characters.map(c => new Option(c, c))); return o; }));
  strokes = []; hideResult(); ready();
}

$('author').addEventListener('submit', e => {
  e.preventDefault();
  const l = LANGS[$('lg').value], c = $('ch').value, reference = $('ref').value.trim(), author = $('au').value.trim(), errors = [];
  if (!strokes.length) errors.push('Draw at least one stroke.');
  if (!reference) errors.push('A reference is required.');
  if (!author) errors.push('Your name is required.');
  $('err').textContent = errors.join(' ');
  if (errors.length) return hideResult();
  const set = { char: c, writing: l.direction, frame: { font: l.font, scale: GLYPH_FRAME.scale }, source: { kind: 'authored', reference }, strokes: strokes.map((points, i) => ({ order: i + 1, points })), review: { status: 'submitted', author } };
  publish(set, l.code, 'Ready for review (not yet approved)', 'Download this file and send it to a second educator. Children will not see these strokes until that person approves them.');
});
function load(text) {
  loaded = null; $('facts').hidden = $('checks').hidden = true; hideResult();
  let set; try { set = JSON.parse(text); } catch { return fail('That is not a stroke file.'); }
  const l = Object.values(LANGS).find(x => x.font === set?.frame?.font && x.groups.some(gr => gr.characters.includes(set.char)));
  const structural = validateStrokeSet({ ...set, source: { ...set?.source, reviewedBy: 'pending' } });
  if (!l || structural.length || !frameMatches(set, l)) return fail(`This file cannot be reviewed. ${structural.join('; ') || 'It does not match a letter and model font in this app.'}`);
  if (set.source.kind !== 'authored' || !set.review?.author?.trim()) return fail('This file has no named author, so it cannot be reviewed.');
  loaded = { set, code: l.code };
  $('f-ch').textContent = set.char; $('f-ch').style.fontFamily = `'${l.font}'`; $('f-lg').textContent = l.name; $('f-au').textContent = set.review.author;
  $('f-ref').textContent = set.source.reference;
  const stale = set.review.status === 'approved' && approvalErrors(set).length;
  $('f-st').textContent = stale ? 'approval no longer valid (edited after review)' : set.review.status.replace('-', ' ');
  $('facts').hidden = $('checks').hidden = false; $('rerr').textContent = '';
  $('checks').querySelectorAll('input').forEach(x => { x.checked = false; });
  ready().then(play);
}
const fail = m => { $('rerr').textContent = m; draw(); };
function play() {
  const set = shown();
  if (!set.length) return;
  stop?.(); background();
  stop = replay(g, W, { strokes: set }, () => { background(); drawStarts(g, W, { strokes: set }, css('--success')); }, { colour: css('--primary') });
}
function decide(status) {
  if (!loaded) return fail('Load a file first.');
  const reviewer = $('rv').value.trim(), note = $('note').value.trim(), { set, code } = loaded, errors = [];
  if (!reviewer) errors.push('Your name is required.');
  else if (reviewer.toLowerCase() === set.review.author.trim().toLowerCase()) errors.push('The reviewer must be a different person from the author.');
  if (status === 'approved' && [...$('checks').querySelectorAll('input')].some(x => !x.checked)) errors.push('Confirm all three checks before approving.');
  if (status === 'changes-requested' && !note) errors.push('Say what needs to change.');
  $('rerr').textContent = errors.join(' ');
  if (errors.length) return hideResult();
  const d = new Date(), reviewedOn = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const out = { ...set, source: { kind: set.source.kind, reference: set.source.reference, ...(status === 'approved' ? { reviewedBy: reviewer } : {}) }, review: { status, author: set.review.author, reviewer, reviewedOn, ...(note ? { note } : {}) } };
  if (status === 'approved') {
    out.review.contentHash = strokeHash(out);
    const problems = validateStrokeFile(LANGS[code], { language: code, strokeSets: [out] });
    if (problems.length) return fail(problems.join('; '));
  }
  $('f-st').textContent = status.replace('-', ' ');
  publish(out, code, status === 'approved' ? 'Approved' : 'Changes requested',
    status === 'approved' ? `Download this file, then a developer adds it with: npm run strokes:add -- ${code} <file>` : 'Download this file and send it back to the author.');
}
$('review').addEventListener('submit', e => { e.preventDefault(); decide('approved'); });
$('changes').onclick = () => decide('changes-requested');
$('load').onclick = () => load($('paste').value);
$('file').onchange = async e => { const f = e.target.files[0]; if (f) { if (f.size > 500000) return fail('That file is too large to be a stroke file.'); const text = await f.text(); $('paste').value = text; load(text); } };
$('undo').onclick = () => { strokes.pop(); hideResult(); draw(); };
$('clear').onclick = () => { strokes = []; hideResult(); draw(); };
$('play').onclick = play;
$('lg').onchange = fillLetters;
$('ch').onchange = () => { strokes = []; hideResult(); ready(); };
$('tab-author').onclick = () => setMode('author');
$('tab-review').onclick = () => setMode('review');

for (const code of ['te', 'hi', 'ar', 'en']) {
  const r = await fetch(`../content/${code}.json`); LANGS[code] = await r.json();
  $('lg').append(new Option(`${LANGS[code].name} (${LANGS[code].nativeName})`, code));
}
fillLetters();
document.body.dataset.ready = '1';
