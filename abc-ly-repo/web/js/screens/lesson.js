// One letter, four stages: Discover, Trace, Guided, From memory.
import { positionalForms } from '../../../src/i18n/forms.js';
import { app, view, $, esc, ic, T, page, persist, go, today, chars, lang, fontOf, groupTitle, activeProfile, stars3 } from '../core.js';
import { markSeen, recordAttempt, recordMemory } from '../../../src/progress/store.js';
import { stars, planFor } from '../../../src/learning/journey.js';
import { totalStars, unlocked } from '../../../src/learning/rewards.js';
import { passes } from '../../../src/engine/coverage.js';
import { evaluate } from '../../../src/engine/strokes.js';
import { createWriter } from '../writing.js';
import { play, hasClip } from '../audio.js';
import { lipi } from '../art/mascot.js';
import { sticker } from '../art/stickers.js';
import { sound, celebrate, calm } from '../fx.js';

// Arabic-script letters change shape inside a word; show the font's own forms (nothing hand-made).
function formsCard(code, l) {
  const f = positionalForms(app.ui.ch); if (!f) return '';
  const cell = (k, v) => `<div class="form-cell${v ? '' : ' form-cell--none'}"><span class="form-glyph" lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)}">${v ? esc(v) : '—'}</span><span class="caption">${T('forms.' + k)}</span></div>`;
  return `<section class="forms-card" aria-label="${T('forms.title')}"><h3>${T('forms.title')}</h3><div class="forms-row">${cell('isolated', f.isolated)}${cell('initial', f.initial)}${cell('medial', f.medial)}${cell('final', f.final)}</div><p class="caption">${T(f.forward ? 'forms.note' : 'forms.nojoin')}</p></section>`;
}
const STAGE_KEYS = ['discover', 'trace', 'guided', 'memory'];
const STAGE_ICONS = ['eye', 'pencil', 'wand', 'bulb'];
export const stageNames = () => STAGE_KEYS.map(k => T('stage.' + k));
const record = () => app.S.progress[activeProfile(app.S).id]?.[lang()]?.[app.ui.ch];
const strokeSet = () => app.STROKES[lang()]?.get(app.ui.ch) ?? null;
// Example word for the letter. These are drafts until a teacher reviews them (see content/words).
export function wordFor(code, ch) {
  const w = app.WORDS[code]?.words;
  if (!w) return null;
  const own = w[ch];
  if (own) return own;
  const upper = code === 'en' ? w[ch.toUpperCase()] : null;
  return upper ? { ...upper, word: upper.word.toLowerCase() } : null;
}

export function openLetter(c, stage = 0) {
  stopAuto();
  const p = activeProfile(app.S), code = lang();
  app.ui.ch = c; app.ui.stage = stage; markSeen(app.S, p.id, code, c); app.S.last = { lang: code, ch: c }; persist(); go('letter');
}
const firstInList = () => { const q = app.ui.rq.length && app.ui.rq.includes(app.ui.ch); return (q ? app.ui.rq : chars(lang())).indexOf(app.ui.ch) === 0; };
// After the last practice stage for the child's age is passed, the next letter opens by itself after a short pause. Any tap or key, Stay here,
// choosing a stage or leaving the screen cancels it, so the child (or a screen-reader user) is never moved without a way to stop.
let autoT = null;
export function stopAuto() { if (autoT) { clearTimeout(autoT); autoT = null; } }
function autoNext() {
  stopAuto(); const ch = app.ui.ch, st = app.ui.stage;
  autoT = setTimeout(() => { autoT = null; if (app.ui.ch === ch && app.ui.stage === st && $('#after [data-act=stay]')) step(1); }, AUTO_MS);
  for (const ev of ['pointerdown', 'keydown']) view.addEventListener(ev, e => { if (!e.target.closest?.('[data-act=next]')) stopAuto(); }, { once: true });
  return `<button class="btn btn--quiet" data-act="stay">${T('tool.stay')}</button><span class="caption" role="status" aria-live="polite">${T('fb.auto')}</span>`;
}
export const AUTO_MS = 2800;
function step(d) {
  stopAuto();
  const code = lang(), q = app.ui.rq.length && app.ui.rq.includes(app.ui.ch), f = q ? app.ui.rq : chars(code), i = f.indexOf(app.ui.ch);
  if (d > 0 && i === f.length - 1) { app.ui.finish = { code, kind: q ? 'revision' : 'alphabet' }; app.ui.rq = []; return go('finish'); }   // the end of the list is a milestone, not a silent wrap-around
  if (d < 0 && i <= 0) return;
  openLetter(f[i + d], q ? 3 : 0);
}

export function vLetter() {
  const S = app.S;
  if (!app.ui.ch && S.last && app.LANGS[S.last.lang]) { app.ui.lang = S.last.lang; app.ui.ch = S.last.ch; }
  if (!app.ui.ch || !chars(lang()).includes(app.ui.ch)) return go('home');
  const p = activeProfile(S), code = lang(), l = app.LANGS[code], cs = chars(code), gi = l.groups.findIndex(x => x.characters.includes(app.ui.ch)), i = cs.indexOf(app.ui.ch), st = app.ui.stage;
  const set = strokeSet(), n = stars(record()), suggested = planFor(p.age).stages;
  const nav = `<div class="row step-nav"><button class="btn btn--quiet" data-act="prev"${firstInList() ? ' disabled' : ''}>${ic('back')}${T('step.prev')}</button><button class="btn btn--quiet" data-act="next">${T('step.next')}${ic('next')}</button></div>`;
  const head = `<div class="lesson-head"><button class="btn btn--quiet btn--back" data-go="home">${ic('back')}${T('tool.back')}</button>
<p class="cat">${esc(groupTitle(code, gi))} · <bdi>${esc(T('letter.of', { n: i + 1, total: cs.length }))}</bdi></p>
<span class="lesson-stars" role="img" aria-label="${esc(T('a11y.letterStars', { n }))}">${stars3(n)}</span></div>
<h1 class="visually-hidden">${esc(T('a11y.letter', { c: app.ui.ch }))}</h1>
<div class="stages" role="group" aria-label="${T('a11y.stages')}">${stageNames().map((s, k) => `<button class="stage" data-act="stage" data-s="${k}"${k === st ? ' aria-current="step"' : ''}${suggested.includes(k) ? '' : ' data-extra="1"'}>${ic(STAGE_ICONS[k])}<span>${k + 1}. ${s}</span></button>`).join('')}</div>`;

  if (st === 0) {
    const w = S.prefs.words ? wordFor(code, app.ui.ch) : null;
    page(`${head}<div class="discover world-${code}">
<section class="glyph-card" aria-label="${T('discover.label')}">
<button class="glyph-btn" data-act="speak" aria-label="${esc(T('a11y.hearLetter', { c: app.ui.ch }))}"><span class="glyph" lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)}">${esc(app.ui.ch)}</span></button>
${set ? `<div class="demo-box writing" id="box"><canvas id="guide" class="guide" aria-hidden="true"></canvas><canvas id="ink" class="ink" role="img" aria-label="${esc(T('a11y.demoArea', { c: app.ui.ch }))}"></canvas></div>` : ''}
<div class="row"><button class="btn" data-act="speak">${ic('speaker')}${T('tool.listen')}</button><button class="btn${hasClip(code, app.ui.ch, 'sound') ? '' : ' btn--quiet is-unavailable'}" data-act="speaksound"${hasClip(code, app.ui.ch, 'sound') ? '' : ' aria-disabled="true"'}>${ic('speaker')}${T('tool.sound')}</button><button class="btn btn--quiet" data-act="slow" aria-pressed="${S.prefs.slow}">${ic('turtle')}${T('discover.slow')}</button>${set ? `<button class="btn btn--quiet" data-act="demo">${ic('eye')}${T('discover.watch')}</button>` : ''}</div>
<p id="audioFb" class="caption" role="status" aria-live="polite">${hasClip(code, app.ui.ch) ? T('audio.hasRecording') : ''}</p></section>
${formsCard(code, l)}
${w ? `<section class="word-card" aria-label="${T('word.label')}">${w.pic ? `<span class="word-pic" aria-hidden="true">${esc(w.pic)}</span>` : ''}<p class="word" lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)}">${esc(w.word)}</p><button class="btn btn--quiet" data-act="speakword">${ic('speaker')}${T('word.hear')}</button></section>` : `<div class="word-card word-card--buddy">${lipi('wave', { colour: p.buddy })}</div>`}
</div>
<div class="row primary-next"><button class="btn btn--accent btn--grow" data-act="stage" data-s="1">${T('discover.nextTrace')}${ic('next')}</button></div>${nav}`, { nav: false, kind: 'child lesson' });
    if (set) { startWriter(l, set).then(() => app.ui.writer?.demo(calm())); app.ui.writer.setMode('guided'); }
    return;
  }
  const noStrokes = st < 3 && !set;
  page(`${head}<div class="lesson writing-on world-${code}"><div class="paper-wrap"><div class="writing" id="box"><canvas id="guide" class="guide" aria-hidden="true"></canvas><canvas id="ink" class="ink" tabindex="0" role="application" aria-roledescription="${esc(T('a11y.padName'))}" aria-label="${esc(T('a11y.writeArea', { c: app.ui.ch }))}" aria-describedby="penHelp"></canvas></div><p id="penHelp" class="caption pen-help">${T('a11y.penHelp')}</p><p id="penLive" class="visually-hidden" role="status" aria-live="assertive"></p>
${st < 3 ? `<div class="paint" role="progressbar" aria-label="${T('a11y.paint')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>` : ''}</div>
<div class="stack side">
<div class="coach">${lipi(st === 3 ? 'think' : 'happy', { colour: p.buddy })}<p>${T('instr.' + st)}</p></div>
<div class="row check-row"><button class="btn btn--grow" data-act="${st === 3 ? 'reveal' : 'check'}">${ic('check')}${st === 3 ? T('tool.reveal') : T('tool.check')}</button>${set && st < 3 ? `<button class="btn btn--quiet" data-act="demo">${ic('eye')}${T('discover.watch')}</button>` : ''}<button class="btn btn--quiet" data-act="speak">${ic('speaker')}${T('tool.listen')}</button></div>
<p id="audioFb" class="caption" role="status" aria-live="polite"></p>
<p id="fb" class="feedback" role="status" aria-live="polite"></p><div id="after" class="row"></div>
<div class="crayons" role="group" aria-label="${T('a11y.colours')}">${[1, 2, 3, 4].map(c => `<button class="crayon" data-act="colour" data-c="${c}" style="--c:var(--crayon-${c})" aria-label="${T('colour.' + c)}" aria-pressed="${app.ui.colour === c}"></button>`).join('')}</div>
<div class="tools"><button class="btn btn--quiet" data-act="undo">${ic('undo')}${T('tool.undo')}</button><button class="btn btn--quiet" data-act="redo">${ic('redo')}${T('tool.redo')}</button><button class="btn btn--quiet" data-act="erase" aria-pressed="false">${ic('eraser')}${T('tool.eraser')}</button><button class="btn btn--quiet" data-act="clear">${ic('trash')}${T('tool.clear')}</button></div>
${noStrokes ? `<p class="caption fine">${T('letter.noStrokes')}</p>` : ''}${nav}</div></div>`, { nav: false, kind: 'child lesson' });
  startWriter(l, set);
  app.ui.writer.setColour(app.ui.colour); app.ui.writer.setMode(['', 'trace', 'guided', ''][st]);
}
// Creates the canvas controller for the screen just rendered; resolves once the model font has loaded.
function startWriter(l, set) {
  app.ui.writer = createWriter({ guide: $('#guide'), ink: $('#ink'), box: $('#box'), onChange: paintMeter, announce: t => { const e = $('#penLive'); if (e) e.textContent = t; }, words: { down: T('a11y.penDown'), up: T('a11y.penUp') } });
  return app.ui.writer.configure(app.ui.ch, fontOf(l), set);
}
function paintMeter(s) {
  const m = view.querySelector('.paint'); if (!m) return;
  const v = s ? Math.round(Math.min(1, s.cov / 0.85) * 100) : 0;
  m.setAttribute('aria-valuenow', v); m.firstElementChild.style.width = v + '%'; m.dataset.ready = passes(s) ? '1' : '0';
}
const say = (text, ok) => { const f = $('#fb'); if (!f) return; f.textContent = text; f.classList.toggle('ok', !!ok); };
// Shows a newly unlocked sticker after the stars are recorded.
function reward(before) {
  const p = activeProfile(app.S), after = totalStars(app.S.progress[p.id]);
  const el = view.querySelector('.lesson-stars');
  if (el) { const n = stars(record()); el.innerHTML = stars3(n); el.setAttribute('aria-label', T('a11y.letterStars', { n })); }
  const pill = view.querySelector('.starpill');
  if (pill) { pill.querySelector('b').textContent = after; pill.setAttribute('aria-label', T('a11y.stars', { n: after })); if (after > before) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); } }
  const fresh = unlocked(after).filter(id => !unlocked(before).includes(id));
  if (fresh.length) view.querySelector('.unlock')?.remove(); // an unopened sticker stays on screen until a newer one
  if (fresh.length) $('#fb').insertAdjacentHTML('afterend', `<button class="unlock" data-go="rewards">${sticker(fresh[0])}<span><b>${T('rewards.new')}</b><small>${T('sticker.' + fresh[0])}</small></span></button>`);
  celebrate(fresh.length > 0 || after > before);
}
const starsNow = () => totalStars(app.S.progress[activeProfile(app.S).id]);
// Feedback from an approved stroke template names one thing to try next.
function strokeAdvice(r) {
  if (!r.strokeCount.ok) return T('stroke.count', { n: r.strokeCount.expected });
  if (!r.order.ok) return T('stroke.order');
  if (!r.start.ok) return T('stroke.start');
  if (!r.direction.ok) return T('stroke.direction');
  return T('stroke.path');
}

const audioSay = t => { const f = $('#audioFb'); if (f) f.textContent = t; };
export const actions = {
  stay() { stopAuto(); const a = $('#after'); a.querySelector('[data-act=stay]')?.remove(); a.querySelector('.caption')?.remove(); say(T('fb.stay')); },
  stage(b) { stopAuto(); app.ui.stage = +b.dataset.s; sound('tap'); vLetter(); },
  prev: () => step(-1),
  next: () => step(1),
  speak: () => play('name', lang(), app.ui.ch, { say: audioSay }),
  speaksound: () => play('sound', lang(), app.ui.ch, { say: audioSay }),
  speakword: () => { const w = wordFor(lang(), app.ui.ch); if (w) play('word', lang(), app.ui.ch, { text: w.word, say: audioSay }); },
  slow(b) { app.S.prefs.slow = !app.S.prefs.slow; persist(); b.setAttribute('aria-pressed', app.S.prefs.slow); },
  demo: () => app.ui.writer?.demo(calm()),
  colour(b) {
    app.ui.colour = +b.dataset.c; app.ui.writer.setColour(app.ui.colour);
    view.querySelectorAll('.crayon').forEach(x => x.setAttribute('aria-pressed', x === b));
    view.querySelector('[data-act="erase"]').setAttribute('aria-pressed', 'false');
  },
  undo: () => app.ui.writer.undo(),
  redo: () => app.ui.writer.redo(),
  clear: () => { app.ui.writer.clear(); say(''); $('#after').innerHTML = ''; view.querySelector('.unlock')?.remove(); },
  erase: b => b.setAttribute('aria-pressed', app.ui.writer.toggleErase()),
  check() {
    const w = app.ui.writer, s = w.score();
    if (!s) return say(T('fb.drawFirst'));
    const p = activeProfile(app.S), set = strokeSet(), strokes = set ? evaluate(set, w.strokes100()) : null;
    const ok = passes(s) && (!strokes || strokes.pass), c = Math.round(s.cov * 100), before = starsNow();
    recordAttempt(app.S, p.id, lang(), app.ui.ch, app.ui.stage, ok, today()); persist();
    if (!ok) {
      sound('gentle');
      return say(s.cov < 0.55 ? T('fb.low', { c }) : !passes(s) ? T('fb.wander') : strokeAdvice(strokes));
    }
    say(strokes ? T('stroke.good') : T('fb.good', { c }), true);
    const nextName = stageNames()[app.ui.stage + 1], goNext = nextName ? `<button class="btn btn--accent" data-act="stage" data-s="${app.ui.stage + 1}">${T('fb.nextStage', { stage: nextName.toLowerCase() })}${ic('next')}</button>` : '';
    const moreLetters = planFor(p.age).stages.includes(app.ui.stage + 1) ? '' : `<button class="btn" data-act="next">${T('tool.next')}${ic('next')}</button>`;
    $('#after').innerHTML = goNext + moreLetters + (moreLetters ? autoNext() : '');
    reward(before);
  },
  reveal() {
    const w = app.ui.writer;
    if (!w.hasInk()) return say(T('fb.writeFirst'));
    w.reveal(); say(T('fb.reveal'));
    $('#after').innerHTML = `<button class="btn" data-act="yes">${ic('check')}${T('tool.wrote')}</button><button class="btn btn--quiet" data-act="no">${ic('refresh')}${T('tool.again')}</button>`;
  },
  yes() {
    const p = activeProfile(app.S), before = starsNow();
    recordMemory(app.S, p.id, lang(), app.ui.ch, true, today()); persist(); say(T('fb.well'), true);
    $('#after').innerHTML = `<button class="btn btn--accent" data-act="next">${T('tool.next')}${ic('next')}</button>` + autoNext(); reward(before);
  },
  no() { const p = activeProfile(app.S); recordMemory(app.S, p.id, lang(), app.ui.ch, false, today()); persist(); app.ui.writer.setMode(''); say(T('fb.okay')); $('#after').innerHTML = ''; },
};
