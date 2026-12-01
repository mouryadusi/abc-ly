// ABC LY web app. Screens only: all learning rules live in ../../src (shared, unit-tested).
import { load, save, createProfile, deleteProfile, activeProfile, markSeen, recordAttempt, recordMemory, recordRecognition, summarize, exportProfile, eraseEverything, isMastered, AGE_BANDS } from '../../src/progress/store.js';
import { validateLanguage } from '../../src/content/validate.js';
import { dayNumber } from '../../src/learning/srs.js';
import { makePuzzle, makeChoice } from '../../src/learning/puzzle.js';
import { pairsForAge, buildDeck, createGame, pick, resolveMiss } from '../../src/learning/memory.js';
import { earned } from '../../src/learning/achievements.js';
import { passes } from '../../src/engine/coverage.js';
import { createWriter } from './writing.js';
import { t as tr, DIR, UI_LANGS, NATIVE } from '../../src/i18n/strings.js';

const CODES = ['en', 'te', 'hi', 'ar'], LANGS = {}, STAGE_KEYS = ['discover', 'trace', 'guided', 'memory'];
const ui = { lang: null, gate: false, ch: null, stage: 0, rq: [], game: null, writer: null, timer: null, confirm: '', pc: null, pl: null, saveFail: false };
const view = document.getElementById('view');
const STAGES_T = () => STAGE_KEYS.map(k => T('stage.' + k));
const langName = c => T('langname.' + c);
const groupTitle = (c, gi) => T(`group.${c}.${gi}`);
// Number ranges such as 5–6 must keep their left-to-right order inside right-to-left text (Arabic).
const rng = a => DIR[uiLang()] === 'rtl' ? '\u2066' + a + '\u2069' : a;
const badgeText = b => { const v = { ...(b.vars || {}) }; if (v.code) { v.lang = langName(v.code); if (v.gi !== undefined) v.group = groupTitle(v.code, v.gi); } const k = 'badge.' + b.key; return { title: T(k + '.title', v), detail: T(k + '.detail', v) }; };
const uiSelect = () => `<div class="field ui-pick"><label for="uipick"><b>${T('parent.uiLang')}</b></label><select id="uipick" name="ui">${UI_LANGS.map(c => `<option value="${c}" lang="${c}"${uiLang() === c ? ' selected' : ''}>${esc(NATIVE[c])}</option>`).join('')}</select></div>`;
// Interface-language chooser. Shown on the very first screen so a grown-up can read everything that follows.
const uiChips = () => `<fieldset><legend>${T('parent.uiLang')}</legend><div class="chips">${UI_LANGS.map(c => `<label class="chip"><input type="radio" name="ui" value="${c}"${uiLang() === c ? ' checked' : ''}><span lang="${c}" dir="${DIR[c]}">${esc(NATIVE[c])}</span></label>`).join('')}</div></fieldset>`;
let S;
const $ = s => view.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const chars = c => LANGS[c].groups.flatMap(g => g.characters);
const fontOf = l => `'${l.font}',sans-serif`;
const lang = () => (ui.lang && LANGS[ui.lang] ? ui.lang : activeProfile(S).language);
const persist = () => { ui.saveFail = !save(localStorage, S); };
const go = r => { if (location.hash === '#' + r) route(); else location.hash = '#' + r; };
const langChips = (name, cur) => `<div class="chips" role="group" aria-label="${T('a11y.language')}">${CODES.map(c => `<label class="chip"><input type="radio" name="${name}" value="${c}"${c === cur ? ' checked' : ''}><span lang="${c}" dir="${LANGS[c].direction}">${esc(LANGS[c].nativeName)}</span></label>`).join('')}</div>`;
// Interface language (separate from the language being learned). Draft translations: see docs/I18N.md.
const uiLang = () => (S && UI_LANGS.includes(S.prefs.ui) ? S.prefs.ui : 'en');
const T = (k, v) => tr(uiLang(), k, v);
const applyUi = () => { document.documentElement.lang = uiLang(); document.documentElement.dir = DIR[uiLang()]; };
const applyTheme = () => { const t = S.prefs.theme; if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };

function page(inner, { tab = '', nav = true } = {}) {
  clearTimeout(ui.timer); ui.writer?.destroy(); ui.writer = null;
  const p = S && activeProfile(S);
  const tb = (r, i, t) => `<button class="tab" data-go="${r}"${tab === r ? ' aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`;
  view.innerHTML = `<header class="topbar"><div class="brand"><img src="assets/logo.svg" alt="">ABC LY</div>${p ? `<div class="who"><span class="avatar" aria-hidden="true">${esc([...p.name][0].toUpperCase())}</span><span>${esc(p.name)}</span></div>` : ''}</header>
<main class="content">${ui.saveFail ? `<p class="notice" role="status">${T('notice.saveFail')}</p>` : ''}${inner}</main>
${nav ? `<nav class="tabs" aria-label="${T('a11y.main')}">${tb('home', 'learn', T('nav.learn'))}${tb('play', 'play', T('nav.play'))}${tb('parent', 'lock', T('nav.parent'))}</nav>` : ''}`;
  const h = view.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } scrollTo(0, 0);
}

// ---------- boot ----------
async function boot() {
  S = load(localStorage); applyTheme(); applyUi();
  view.innerHTML = '<header class="topbar"><div class="brand"><img src="assets/logo.svg" alt="">ABC LY</div></header><main class="content" aria-busy="true"><p class="caption" role="status">' + T('load.busy') + '</p><div class="tiles">' + '<div class="skeleton sk-tile"></div>'.repeat(12) + '</div></main>';
  try {
    const all = await Promise.all(CODES.map(async c => { const r = await fetch(`../content/${c}.json`); if (!r.ok) throw new Error(c); return r.json(); }));
    for (const l of all) { const e = validateLanguage(l); if (e.length) throw new Error(e[0]); LANGS[l.code] = l; }
  } catch { view.innerHTML = `<header class="topbar"><div class="brand"><img src="assets/logo.svg" alt="">ABC LY</div></header><main class="content"><section class="hero"><h1>${T('err.loadTitle')}</h1><p class="lede">${T('err.loadBody')}</p><div><button class="btn" data-act="retry">${ic('refresh')}${T('act.retry')}</button></div></section></main>`; return; }
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  route();
}
function route() {
  const r = location.hash.slice(1) || 'home', p = activeProfile(S);
  if (!p && r !== 'welcome') return go('welcome');
  if (r !== 'parent' && r !== 'gate') ui.gate = false;
  if (r === 'parent' && !ui.gate) return go('gate');
  ({ welcome: () => vWelcome(false), add: () => vWelcome(true), home: vHome, letter: vLetter, play: vPlay, gate: vGate, parent: vParent }[r] || vHome)();
}

// ---------- screens ----------
function vWelcome(adding) {
  const first = !S.profiles.length;
  page(`<section class="hero" aria-labelledby="h">
<h1 id="h">${T(first ? 'welcome.first.title' : 'welcome.add.title')}</h1>
<p class="lede">${T(first ? 'welcome.first.lede' : 'welcome.add.lede')}</p>
${first ? uiSelect() : ''}
<form id="setup" class="stack" novalidate>
<div class="field"><label for="nm"><b>${T('setup.name')}</b></label><input id="nm" name="nm" type="text" maxlength="40" autocomplete="off" aria-describedby="err"></div>
<fieldset><legend>${T('setup.age')}</legend><div class="chips">${AGE_BANDS.map((a, i) => `<label class="chip"><input type="radio" name="age" value="${a}"${i === 1 ? ' checked' : ''}><span>${T('setup.years', { a: rng(a.replace('-', '–')) })}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>${T('setup.lang')}</legend>${langChips('lang', 'en')}</fieldset>
<p class="error" id="err" role="alert"></p>
<div class="row"><button class="btn" type="submit">${T('welcome.start')}</button>${first ? '' : `<button class="btn btn--quiet" type="button" data-go="parent">${T('act.cancel')}</button>`}</div>
<p class="caption">${T('setup.privacy')}</p></form></section>`, { nav: false });
}
function vHome() {
  ui.rq = []; const p = activeProfile(S), code = lang(), l = LANGS[code], cs = chars(code), sm = summarize(S, p.id, cs, code, dayNumber());
  const P = S.progress[p.id]?.[code] ?? {}, badges = earned(S.progress[p.id], LANGS);
  page(`<h1>${esc(T('home.hello', { name: p.name }))}</h1>${langChips('hl', code)}
<p class="caption section">${esc(T(`langnote.${code}`))}</p>
${S.profiles.length > 1 ? `<div class="chips section" role="group" aria-label="${T('a11y.who')}">${S.profiles.map(q => `<label class="chip"><input type="radio" name="who" value="${q.id}"${q.id === p.id ? ' checked' : ''}><span>${esc(q.name)}</span></label>`).join('')}</div>` : ''}
<section class="card banner section" aria-labelledby="pt"><div><h2 id="pt">${T('rev.title')}</h2><p>${sm.due.length ? `${T(sm.due.length > 1 ? 'rev.many' : 'rev.one', { n: sm.due.length })}` : `${T('rev.none')}`}</p></div>${sm.due.length ? `<button class="btn btn--accent" data-act="revise">${T('rev.start')}</button>` : ''}</section>
${l.groups.map((g, gi) => `<section class="section"><h2>${esc(groupTitle(code, gi))}</h2><div class="tiles" dir="${l.direction}">${g.characters.map(c => { const r = P[c] || {}, st = isMastered(r) ? 'mastered' : r.seen ? 'started' : 'new';
  return `<button class="tile" data-act="open" data-c="${esc(c)}" data-state="${st}" lang="${code}" style="font-family:${fontOf(l)}" aria-label="${esc(T(st === 'mastered' ? 'a11y.letterMastered' : st === 'started' ? 'a11y.letterStarted' : 'a11y.letter', { c }))}">${esc(c)}${st !== 'new' ? `<svg class="ic mark" aria-hidden="true"><use href="#i-${st === 'mastered' ? 'star' : 'check'}"/></svg>` : ''}</button>`; }).join('')}</div></section>`).join('')}
<section class="section" aria-labelledby="bd"><h2 id="bd">${T('home.badges')}</h2>${badges.length ? `<ul class="badges">${badges.map(b => `<li class="badge" title="${esc(badgeText(b).detail)}">${ic('star')}${esc(badgeText(b).title)}</li>`).join('')}</ul>` : `<p class="caption">${T('home.noBadges')}</p>`}</section>`, { tab: 'home' });
}
function openLetter(c, stage = 0) {
  const p = activeProfile(S), code = lang(); ui.ch = c; ui.stage = stage; markSeen(S, p.id, code, c); S.last = { lang: code, ch: c }; persist(); go('letter');
}
function step(d) { const code = lang(), q = ui.rq.length && ui.rq.includes(ui.ch), f = q ? ui.rq : chars(code), i = f.indexOf(ui.ch); openLetter(f[(i + d + f.length) % f.length], q ? 3 : 0); }
const voiceFor = c => ('speechSynthesis' in window) && speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(LANGS[c].speechLang));
function speak(text, code) {
  const fb = $('#audioFb'); const say = m => { if (fb) fb.textContent = m; };
  if (!('speechSynthesis' in window)) return say(T('audio.none'));
  const v = voiceFor(code);
  if (!v) return say(T('audio.noVoice', { lang: langName(code) }));
  say(T('audio.deviceVoice'));
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = S.prefs.slow ? 0.55 : 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function vLetter() {
  if (!ui.ch && S.last && LANGS[S.last.lang]) { ui.lang = S.last.lang; ui.ch = S.last.ch; }
  if (!ui.ch) return go('home');
  const code = lang(), l = LANGS[code], cs = chars(code), g = l.groups.find(x => x.characters.includes(ui.ch)), i = cs.indexOf(ui.ch), st = ui.stage;
  const nav = `<div class="row"><button class="btn btn--quiet" data-act="prev">${ic('back')}${T('step.prev')}</button><button class="btn btn--quiet" data-act="next">${T('step.next')}${ic('next')}</button></div>`;
  const stages = `<div class="stages" role="group" aria-label="${T('a11y.stages')}">${STAGES_T().map((s, k) => `<button class="stage" data-act="stage" data-s="${k}"${k === st ? ' aria-current="step"' : ''}>${k + 1}. ${s}</button>`).join('')}</div>`;
  const head = `<div class="row"><button class="btn btn--quiet" data-go="home">${ic('back')}${T('tool.back')}</button></div><h1 class="visually-hidden">${esc(T('a11y.letter', { c: ui.ch }))}</h1><p class="cat">${esc(groupTitle(code, l.groups.indexOf(g)))} · ${esc(T('letter.of', { n: i + 1, total: cs.length }))}</p>`;
  if (st === 0) {
    page(`<div class="stack">${head}${stages}</div><section class="glyph-card card" aria-label="${T('discover.label')}"><div class="glyph" lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)}">${esc(ui.ch)}</div>
<div class="row"><button class="btn" data-act="speak">${ic('speaker')}${T('tool.listen')}</button><button class="btn btn--quiet" data-act="slow" aria-pressed="${S.prefs.slow}">${T('discover.slow')}</button><button class="btn btn--accent" data-act="stage" data-s="1">${T('discover.nextTrace')}${ic('next')}</button></div>
<p id="audioFb" class="caption" role="status" aria-live="polite"></p></section>${nav}`, { nav: false });
    return;
  }
  page(`<div class="stack">${head}${stages}</div><div class="lesson writing-on"><div><div class="writing" id="box"><canvas id="guide" class="guide" aria-hidden="true"></canvas><canvas id="ink" class="ink" role="img" aria-label="${esc(T('a11y.writeArea', { c: ui.ch }))}"></canvas></div></div>
<div class="stack"><p>${T('instr.' + st)}</p>${st < 3 ? `<p class="caption">${T('letter.noStrokes')}</p>` : ''}
<div class="row"><button class="btn" data-act="${st === 3 ? 'reveal' : 'check'}">${ic('check')}${st === 3 ? T('tool.reveal') : T('tool.check')}</button></div>
<div class="tools"><button class="btn btn--quiet" data-act="undo">${ic('undo')}${T('tool.undo')}</button><button class="btn btn--quiet" data-act="redo">${ic('redo')}${T('tool.redo')}</button><button class="btn btn--quiet" data-act="erase" aria-pressed="false">${ic('eraser')}${T('tool.eraser')}</button><button class="btn btn--quiet" data-act="clear">${ic('trash')}${T('tool.clear')}</button></div>
<p id="fb" class="feedback" role="status" aria-live="polite"></p><div id="after" class="row"></div>${nav}</div></div>`, { nav: false });
  ui.writer = createWriter({ guide: $('#guide'), ink: $('#ink'), box: $('#box') }); ui.writer.configure(ui.ch, fontOf(l)); ui.writer.setMode(['', 'trace', 'guided', ''][st]);
}
function vPlay() {
  const p = activeProfile(S), code = lang(), l = LANGS[code], G = ui.game;
  if (!G) return page(`<h1>${T('play.h1')}</h1>${langChips('gl', code)}<div class="games section">
<section class="card"><h2>${T('play.missing.title')}</h2><p>${T('play.missing.body')}</p><button class="btn" data-act="game" data-g="missing">${T('act.play')}</button></section>
<section class="card"><h2>${T('play.pairs.title')}</h2><p>${T('play.pairs.body', { pairs: pairsForAge(p.age), age: rng(p.age.replace('-', '–')) })}</p><button class="btn" data-act="game" data-g="pairs">${T('act.play')}</button></section>
<section class="card"><h2>${T('play.listen.title')}</h2><p>${esc(T('play.listen.body', { lang: langName(code) }))}</p><button class="btn" data-act="game" data-g="listen">${T('act.play')}</button></section></div>`, { tab: 'play' });
  const back = `<div class="row"><button class="btn btn--quiet" data-act="games">${ic('back')}${T('play.all')}</button></div>`;
  const groups = l.groups.map(g => g.characters), score = G.n ? `<p class="caption">${T('play.score', { ok: G.ok, n: G.n })}</p>` : '';
  const opts = q => `<div class="opts" dir="${l.direction}">${q.opts.map(o => `<button class="opt" data-act="opt" data-o="${esc(o)}" lang="${code}" style="font-family:${fontOf(l)}">${esc(o)}</button>`).join('')}</div>`;
  if (G.g === 'missing') {
    const q = G.q ??= makePuzzle(groups); if (!q) return page(`${back}<p class="notice">${T('play.noGroup')}</p>`, { tab: 'play' });
    page(`${back}<h1>${T('play.missing.title')}</h1><p>${T('play.missing.q')}</p><div class="seq" dir="${l.direction}" lang="${code}" style="font-family:${fontOf(l)}">${q.run.map((c, k) => k === q.hole && !q.done ? `<span class="gap" aria-label="${T('a11y.gap')}">?</span>` : `<span>${esc(c)}</span>`).join('')}</div>${opts(q)}
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.yes') : q.miss ? T('play.notThat') : ''}</p>${q.done ? `<div class="row"><button class="btn" data-act="again">${T('play.next')}</button></div>` : ''}${score}`, { tab: 'play' });
  } else if (G.g === 'listen') {
    if (!voiceFor(code)) return page(`${back}<h1>${T('play.listen.title')}</h1><p class="notice" role="status">${esc(T('play.listen.nosound', { lang: langName(code) }))}</p>`, { tab: 'play' });
    const q = G.q ??= makeChoice(groups);
    page(`${back}<h1>${T('play.listen.title')}</h1><p>${T('play.listen.instr')}</p><div class="row"><button class="btn" data-act="hear">${ic('speaker')}${T('play.hear')}</button></div><p id="audioFb" class="caption" role="status" aria-live="polite"></p>${opts(q)}
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.listen.yes') : q.miss ? T('play.listen.miss') : ''}</p>${q.done ? `<div class="row"><button class="btn" data-act="again">${T('tool.next')}</button></div>` : ''}${score}`, { tab: 'play' });
  } else {
    const g = G.m ??= createGame(buildDeck(chars(code), pairsForAge(p.age)));
    page(`${back}<h1>${T('play.pairs.title')}</h1><p>${T('play.pairs.instr')}</p><div class="deck" id="deck" dir="${l.direction}">${g.deck.map((c, k) => `<button class="cardface" data-act="card" data-i="${k}" lang="${code}" style="font-family:${fontOf(l)}"></button>`).join('')}</div><p id="fb" class="feedback" role="status" aria-live="polite"></p><div id="after" class="row"></div>`, { tab: 'play' });
    paintDeck();
  }
}
function paintDeck() {
  const g = ui.game.m; view.querySelectorAll('.cardface').forEach((b, k) => { const c = g.deck[k], up = g.open.includes(k) || g.matched.has(c.ch);
    b.dataset.up = up ? '1' : '0'; b.dataset.done = g.matched.has(c.ch) ? '1' : '0'; b.textContent = up ? c.ch : ''; b.setAttribute('aria-label', up ? T('a11y.letter', { c: c.ch }) : T('a11y.cardDown', { n: k + 1 })); });
}
function vGate() {
  const a = 11 + Math.floor(Math.random() * 8), b = 13 + Math.floor(Math.random() * 8); ui.gateAns = a + b;
  page(`<section class="hero"><h1>${T('gate.title')}</h1><p class="lede">${T('gate.lead')}</p>
<form id="gateForm" class="stack" novalidate><div class="field"><label for="ga"><b>${a} + ${b} = ?</b></label><input id="ga" type="text" inputmode="numeric" autocomplete="off" aria-describedby="gerr"></div><p class="error" id="gerr" role="alert"></p>
<div class="row"><button class="btn" type="submit">${T('gate.open')}</button><button class="btn btn--quiet" type="button" data-go="home">${T('act.back')}</button></div></form></section>`, { tab: 'parent' });
}
function vParent() {
  const cur = S.profiles.find(q => q.id === ui.pc) || activeProfile(S); ui.pc = cur.id; const code = ui.pl && LANGS[ui.pl] ? ui.pl : cur.language; ui.pl = code;
  const l = LANGS[code], cs = chars(code), sm = summarize(S, cur.id, cs, code, dayNumber()), badges = earned(S.progress[cur.id], LANGS);
  const row = (t, n) => `<div class="meter"><span>${t}</span><div class="bar" role="img" aria-label="${esc(T('a11y.meter', { t, n, total: sm.total }))}"><i style="width:${Math.round(100 * n / sm.total)}%"></i></div><span>${n}/${sm.total}</span></div>`;
  const conf = (id, ask, label, yes) => ui.confirm === id ? `<div class="card danger stack" role="alertdialog" aria-label="${T('a11y.confirm')}"><p><b>${ask}</b></p><div class="row"><button class="btn btn--parent" data-act="${yes}" data-id="${esc(cur.id)}">${label}</button><button class="btn btn--parent btn--quiet" data-act="cancel">${T('act.keep')}</button></div></div>` : '';
  page(`<h1>${T('nav.parent')}</h1><div class="chips" role="group" aria-label="${T('a11y.child')}">${S.profiles.map(q => `<label class="chip"><input type="radio" name="pc" value="${q.id}"${q.id === cur.id ? ' checked' : ''}><span>${esc(q.name)}</span></label>`).join('')}</div>
<div class="section">${langChips('pl', code)}</div>
<section class="card section" aria-labelledby="pr"><h2 id="pr">${esc(T('parent.progressIn', { name: cur.name, lang: langName(code) }))}</h2>${row(T('m.introduced'), sm.introduced)}${row(T('m.recognised'), sm.recognised)}${row(T('m.traced'), sm.traced)}${row(T('m.guided'), sm.guided)}${row(T('m.memory'), sm.memory)}${row(T('m.mastered'), sm.mastered)}
<p class="caption">${T('parent.masteryNote')}</p>
<p>${T('parent.needs')} ${sm.needs.length ? `<span lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)};font-size:var(--fs-h2)">${sm.needs.map(esc).join(' ')}</span>` : T('parent.needsNone')}. ${T('parent.due', { n: sm.due.length })}</p></section>
<section class="section" aria-labelledby="bg"><h2 id="bg">${T('parent.badgesEarned')}</h2>${badges.length ? `<ul class="badges">${badges.map(b => `<li class="badge">${ic('star')}${esc(badgeText(b).title)}: ${esc(badgeText(b).detail)}</li>`).join('')}</ul>` : `<p class="caption">${T('parent.noBadges')}</p>`}</section>
<div class="split section"><section class="card stack" aria-labelledby="ch"><h2 id="ch">${T('parent.children')}</h2><div class="row"><button class="btn btn--parent" data-go="add">${ic('plus')}${T('welcome.add.title')}</button><button class="btn btn--parent btn--quiet" data-act="export">${ic('download')}${esc(T('parent.download', { name: cur.name }))}</button><button class="btn btn--parent btn--quiet" data-act="askdel">${ic('trash')}${esc(T('parent.deleteChild', { name: cur.name }))}</button></div>${conf('del', esc(T('parent.confirmDel', { name: cur.name })), T('act.delete'), 'del')}<p class="caption">${T('parent.localOnly')}</p></section>
<section class="card stack" aria-labelledby="st"><h2 id="st">${T('parent.settings')}</h2>${uiChips()}<fieldset><legend>${T('parent.appearance')}</legend><div class="chips">${['system', 'light', 'dark'].map(t => `<label class="chip"><input type="radio" name="theme" value="${t}"${S.prefs.theme === t ? ' checked' : ''}><span>${T('theme.' + t)}</span></label>`).join('')}</div></fieldset>
<div class="row"><button class="btn btn--parent btn--quiet" data-act="askerase">${T('parent.erase')}</button></div>${conf('erase', T('parent.confirmErase'), T('act.eraseAll'), 'erase')}<p class="caption">${T('parent.i18nDraft')}</p></section></div>`, { tab: 'parent' });
}

// ---------- events ----------
view.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-act]'); if (!b) return;
  if (b.dataset.go) return go(b.dataset.go);
  const a = b.dataset.act, p = activeProfile(S), code = p && lang(), w = ui.writer, fb = t => { const f = $('#fb'); if (f) { f.textContent = t; f.classList.remove('ok'); } };
  if (a === 'retry') return boot();
  if (a === 'open') return openLetter(b.dataset.c, 0);
  if (a === 'revise') { ui.rq = summarize(S, p.id, chars(code), code, dayNumber()).due; return ui.rq.length && openLetter(ui.rq[0], 3); }
  if (a === 'stage') { ui.stage = +b.dataset.s; return vLetter(); }
  if (a === 'prev') return step(-1); if (a === 'next') return step(1);
  if (a === 'speak') return speak(ui.ch, code);
  if (a === 'slow') { S.prefs.slow = !S.prefs.slow; persist(); return b.setAttribute('aria-pressed', S.prefs.slow); }
  if (a === 'undo') return w.undo(); if (a === 'redo') return w.redo(); if (a === 'clear') return w.clear();
  if (a === 'erase') return b.setAttribute('aria-pressed', w.toggleErase());
  if (a === 'check') {
    const s = w.score(); if (!s) return fb(T('fb.drawFirst'));
    const ok = passes(s), c = Math.round(s.cov * 100); recordAttempt(S, p.id, code, ui.ch, ui.stage, ok); persist();
    fb(ok ? T('fb.good', { c }) : s.cov < 0.55 ? T('fb.low', { c }) : T('fb.wander'));
    if (ok) { $('#fb').classList.add('ok'); $('#after').innerHTML = `<button class="btn btn--accent" data-act="stage" data-s="${ui.stage + 1}">${T('fb.nextStage', { stage: STAGES_T()[ui.stage + 1].toLowerCase() })}${ic('next')}</button>`; } return;
  }
  if (a === 'reveal') {
    if (!w.hasInk()) return fb(T('fb.writeFirst'));
    w.reveal(); fb(T('fb.reveal'));
    $('#after').innerHTML = `<button class="btn" data-act="yes">${T('tool.wrote')}</button><button class="btn btn--quiet" data-act="no">${T('tool.again')}</button>`; return;
  }
  if (a === 'yes') { recordMemory(S, p.id, code, ui.ch, true); persist(); fb(T('fb.well')); $('#fb').classList.add('ok'); $('#after').innerHTML = `<button class="btn btn--accent" data-act="next">${T('tool.next')}${ic('next')}</button>`; return; }
  if (a === 'no') { recordMemory(S, p.id, code, ui.ch, false); persist(); w.clear(); fb(T('fb.okay')); $('#after').innerHTML = ''; return; }
  if (a === 'game') { ui.game = { g: b.dataset.g, ok: 0, n: 0 }; return vPlay(); }
  if (a === 'games') { ui.game = null; return vPlay(); }
  if (a === 'again') { ui.game.q = null; return vPlay(); }
  if (a === 'hear') { const q = ui.game.q; return speak(q.ans, code); }
  if (a === 'opt') {
    const G = ui.game, q = G.q; if (q.done) return;
    if (b.dataset.o === q.ans) { q.done = 1; G.n++; if (!q.miss) { G.ok++; recordRecognition(S, p.id, code, q.ans, true); persist(); } } else q.miss = 1;
    return vPlay();
  }
  if (a === 'card') {
    const g = ui.game.m, r = pick(g, +b.dataset.i); if (r.event === 'ignored') return; paintDeck();
    if (r.event === 'miss') { ui.timer = setTimeout(() => { resolveMiss(g); paintDeck(); }, 900); }
    if (r.event === 'match' && r.done) { $('#fb').textContent = T('play.pairs.done', { moves: g.moves }); $('#fb').classList.add('ok'); $('#after').innerHTML = `<button class="btn" data-act="newdeck">${T('play.again')}</button>`; }
    return;
  }
  if (a === 'newdeck') { ui.game.m = null; return vPlay(); }
  if (a === 'export') {
    const cur = S.profiles.find(q => q.id === ui.pc), blob = new Blob([JSON.stringify(exportProfile(S, cur.id), null, 2)], { type: 'application/json' }), el = document.createElement('a');
    el.href = URL.createObjectURL(blob); el.download = `abcly-${cur.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`; document.body.append(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(el.href), 1000); return;
  }
  if (a === 'askdel') { ui.confirm = 'del'; return vParent(); } if (a === 'askerase') { ui.confirm = 'erase'; return vParent(); } if (a === 'cancel') { ui.confirm = ''; return vParent(); }
  if (a === 'del') { deleteProfile(S, b.dataset.id); ui.confirm = ''; ui.pc = null; ui.lang = null; persist(); return S.profiles.length ? vParent() : go('welcome'); }
  if (a === 'erase') { S = eraseEverything(localStorage); applyTheme(); ui.confirm = ''; ui.pc = ui.lang = ui.ch = null; return go('welcome'); }
});
view.addEventListener('change', e => {
  const t = e.target, p = activeProfile(S);
  if (t.name === 'hl' || t.name === 'gl') { ui.lang = t.value; p.language = t.value; ui.game = null; persist(); return t.name === 'hl' ? vHome() : vPlay(); }
  if (t.name === 'who') { S.active = t.value; ui.lang = null; persist(); return vHome(); }
  if (t.name === 'pc') { ui.pc = t.value; ui.pl = null; ui.confirm = ''; return vParent(); }
  if (t.name === 'pl') { ui.pl = t.value; return vParent(); }
  if (t.name === 'ui' && UI_LANGS.includes(t.value)) { S.prefs.ui = t.value; applyUi(); persist(); return route(); }
  if (t.name === 'theme') { S.prefs.theme = t.value; applyTheme(); persist(); }
});
view.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'setup') {
    const f = new FormData(e.target), r = createProfile(S, { name: f.get('nm') ?? $('#nm').value, age: f.get('age'), language: f.get('lang') });
    if (!r.ok) { $('#err').textContent = r.code ? T(r.code, r.vars || {}) : r.error; return $('#nm').focus(); }
    ui.lang = r.profile.language; ui.pc = null; persist(); return go('home');
  }
  if (e.target.id === 'gateForm') {
    if ($('#ga').value.trim() === String(ui.gateAns)) { ui.gate = true; return go('parent'); }
    $('#gerr').textContent = T('gate.wrong'); const m = $('#gerr').textContent; vGate(); $('#gerr').textContent = m;
  }
});
addEventListener('hashchange', () => S && Object.keys(LANGS).length && route());
window.__t = { state: () => S, game: () => ui.game };
boot();
