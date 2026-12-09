// Five recognition games. Games record "recognised"; they never count as writing or mastery.
import { app, view, $, esc, ic, T, page, persist, today, chars, lang, fontOf, langChips, langName, rng, activeProfile } from '../core.js';
import { recordRecognition } from '../../../src/progress/store.js';
import { logGame } from '../../../src/progress/activity.js';
import { makePuzzle, makeChoice } from '../../../src/learning/puzzle.js';
import { makeGap } from '../../../src/learning/wordgap.js';
import { makeSum, answerSum } from '../../../src/learning/sums.js';
import { makeCount, answerCount } from '../../../src/learning/counting.js';
import { makeBuild, placeBuild, undoBuild, builtText } from '../../../src/learning/wordbuild.js';
import { practiceWins } from '../../../src/learning/rewards.js';
import { pairsForAge, buildDeck, createGame, pick, resolveMiss } from '../../../src/learning/memory.js';
import { makePop, popBubble, makeOrder, placeTile } from '../../../src/learning/games.js';
import { play, voiceFor, hasClip } from '../audio.js';
import { lipi } from '../art/mascot.js';
import { sound, celebrate } from '../fx.js';

const ART = {
  sums: `<text x="8" y="50" font-size="34" font-weight="800" fill="#fff" opacity=".9">+</text><text x="46" y="50" font-size="34" font-weight="800" fill="#fff" opacity=".75">−</text>`,
  count: `<circle cx="22" cy="40" r="11" fill="#fff" opacity=".9"/><circle cx="46" cy="26" r="11" fill="#fff" opacity=".75"/><circle cx="68" cy="44" r="11" fill="#fff" opacity=".9"/>`,
  build: `<rect x="6" y="44" width="22" height="20" rx="5" fill="#fff" opacity=".7"/><rect x="34" y="44" width="22" height="20" rx="5" fill="#fff" opacity=".7"/><rect x="62" y="44" width="22" height="20" rx="5" fill="#fff" opacity=".7"/><rect x="20" y="12" width="22" height="20" rx="5" fill="#fff" opacity=".95"/><rect x="48" y="12" width="22" height="20" rx="5" fill="#fff" opacity=".95"/>`,
  missing: `<rect x="6" y="22" width="22" height="30" rx="7" fill="#fff"/><rect x="33" y="22" width="22" height="30" rx="7" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 5"/><rect x="60" y="22" width="22" height="30" rx="7" fill="#fff"/><path d="M40 33q0-6 5-6t5 5q0 3-5 6v3" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><circle cx="45" cy="46" r="2.4" fill="#fff"/>`,
  pairs: `<g transform="rotate(-10 30 38)"><rect x="14" y="16" width="30" height="42" rx="8" fill="#fff" opacity=".65"/></g><g transform="rotate(8 56 38)"><rect x="42" y="16" width="30" height="42" rx="8" fill="#fff"/><path d="M57 27l3.5 7 7.5 1-5.5 5 1.5 7.5-7-3.7-7 3.7 1.5-7.5-5.500-5 7.500-1z" fill="#F2A33A"/></g>`,
  listen: `<path d="M20 28h10l16-13v44L30 46H20z" fill="#fff"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M55 27q8 10 0 20"/><path d="M65 19q17 18 0 36"/></g>`,
  pop: `<circle cx="30" cy="42" r="20" fill="#fff"/><circle cx="63" cy="24" r="14" fill="#fff" opacity=".75"/><circle cx="66" cy="56" r="9" fill="#fff" opacity=".55"/><path d="M20 35q3-8 10-10" fill="none" stroke="#F2A33A" stroke-width="4" stroke-linecap="round"/>`,
  order: `<rect x="8" y="46" width="20" height="18" rx="5" fill="#fff" opacity=".6"/><rect x="34" y="32" width="20" height="32" rx="5" fill="#fff" opacity=".8"/><rect x="60" y="14" width="20" height="50" rx="5" fill="#fff"/><path d="M10 28l22-12m0 0h-11m11 0l-4 10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
};
export const GAMES = ['missing', 'pairs', 'listen', 'pop', 'order', 'build', 'count', 'sums'];
// Listening needs sound: a device voice, or at least four family recordings from one group.
const recordedGroups = code => app.LANGS[code].groups.map(g => g.characters.filter(c => hasClip(code, c))).filter(g => g.length >= 4);
const listenGroups = code => (voiceFor(code) ? app.LANGS[code].groups.map(g => g.characters) : recordedGroups(code));
const finished = () => { const p = activeProfile(app.S); logGame(app.S, p.id, today()); persist(); };
const recognised = ch => { const p = activeProfile(app.S); recordRecognition(app.S, p.id, lang(), ch, true); };

export function vPlay() {
  const p = activeProfile(app.S), code = lang(), l = app.LANGS[code], G = app.ui.game, age = rng(p.age.replace('-', '–'));
  // Answering inside a game re-draws the same screen: keep the scroll position and put focus on the result.
  const here = G ? 'play:' + G.g : 'play', stay = G && app.ui.shown === here; app.ui.shown = here;
  const render = inner => page(inner, { tab: 'play', kind: 'child', stay });
  if (!G) {
    const body = { missing: T('play.missing.body'), pairs: T('play.pairs.body', { pairs: pairsForAge(p.age), age }), listen: T('play.listen.body', { lang: langName(code) }), pop: T('play.pop.body'), order: T('play.order.body'), build: T('play.build.body'), count: T('play.count.body'), sums: T('play.sums.body') };
    return render(`<h1>${T('play.h1')}</h1>${langChips('gl', code)}<div class="games section">${GAMES.map(g => `<section class="card game game-${g}" aria-labelledby="gm-${g}"><div class="game-art"><svg viewBox="0 0 90 74" aria-hidden="true">${ART[g]}</svg></div><h2 id="gm-${g}">${T('play.' + g + '.title')}</h2><p>${esc(body[g])}</p><button class="btn" data-act="game" data-g="${g}">${ic('play')}${T('act.play')}</button></section>`).join('')}</div>`);
  }
  const back = `<div class="row"><button class="btn btn--quiet" data-act="games">${ic('back')}${T('play.all')}</button></div>`;
  const groups = l.groups.map(g => g.characters), score = G.n ? `<p class="caption">${T('play.score', { ok: G.ok, n: G.n })} · ${T('play.wins', { n: practiceWins(app.S.progress[p.id]) })}</p>` : '';
  const font = `style="font-family:${fontOf(l)}"`;
  const head = title => `${back}<div class="game-head">${lipi('think', { colour: p.buddy })}<h1>${title}</h1></div>`;
  const opts = q => `<div class="opts" dir="${l.direction}">${q.opts.map(o => `<button class="opt" data-act="opt" data-o="${esc(o)}" lang="${code}" ${font}>${esc(o)}</button>`).join('')}</div>`;
  const none = title => render(`${head(title)}<p class="notice">${T('play.noGroup')}</p>`);

  if (G.g === 'missing') {
    // Level 1: the first letter of a real word from the language's word list (with its picture). Level 2, after five questions:
    // the missing letter in a run of the alphabet. A language without a usable word list goes straight to level 2.
    const wordQ = () => { const wf = app.WORDS[code]; return wf ? makeGap(l, wf, { avoid: G.seen ??= [] }) : null; };
    const q = G.q ??= ((G.n < 5 && wordQ()) || makePuzzle(groups)); if (!q) return none(T('play.missing.title'));
    if (q.kind === 'word' && !G.seen?.includes(q.word)) (G.seen ??= []).push(q.word);
    if (q.kind === 'word') {
      const shown = q.done ? esc(q.ans) : `<span class="gap" aria-label="${T('a11y.gap')}">?</span>`;
      return render(`${head(T('play.missing.title'))}<p>${T('play.missing.wordq')}</p><div class="gap-word" dir="${l.direction}" lang="${code}" ${font}>${q.pic ? `<span class="word-pic" aria-hidden="true">${esc(q.pic)}</span>` : ''}<span class="gap-text">${shown}<span>${esc(q.after)}</span></span></div>${opts(q)}
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.yes') : q.miss ? T('play.notThat') : ''}</p>${score}<p id="audioFb" class="caption" role="status" aria-live="polite"></p>${q.done ? `<div class="row"><button class="btn btn--quiet" data-act="hearword">${ic('speaker')}${T('word.hear')}</button><button class="btn btn--accent" data-act="again">${T('play.next')}</button></div>` : ''}`);
    }
    return render(`${head(T('play.missing.title'))}<p>${T('play.missing.orderq')}</p><div class="seq" dir="${l.direction}" lang="${code}" ${font}>${q.run.map((c, k) => (k === q.hole && !q.done ? `<span class="gap" aria-label="${T('a11y.gap')}">?</span>` : `<span>${esc(c)}</span>`)).join('')}</div>${opts(q)}
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.yes') : q.miss ? T('play.notThat') : ''}</p>${q.done ? `<div class="row"><button class="btn" data-act="again">${T('play.next')}</button></div>` : ''}${score}`);
  }
  if (G.g === 'build') {
    const wf = app.WORDS[code], q = G.q ??= (wf ? makeBuild(l, wf, { avoid: G.seen ??= [] }) : null);
    if (!q) return none(T('play.build.title'));
    if (!G.seen?.includes(q.word)) (G.seen ??= []).push(q.word);
    const slots = q.parts.map((c, k) => (k < q.placed.length ? `<span class="filled">${esc(q.tiles.find(t => t.id === q.placed[k]).c)}</span>` : `<span class="gap" aria-hidden="true">${' '}</span>`)).join('');
    return render(`${head(T('play.build.title'))}<p>${T('play.build.instr')}</p>
<div class="gap-word" lang="${code}" dir="${l.direction}" ${font}>${q.pic ? `<span class="word-pic" aria-hidden="true">${esc(q.pic)}</span>` : ''}<span class="seq slots" role="group" aria-label="${T('play.build.yours')}">${slots}</span></div>
<div class="opts" dir="${l.direction}" role="group" aria-label="${T('play.build.pending')}">${q.tiles.map(t => `<button class="opt" data-act="btile" data-i="${t.id}" lang="${code}" ${font}${q.placed.includes(t.id) ? ' disabled' : ''}>${esc(t.c)}</button>`).join('')}</div>
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.build.done') + ' ' + esc(builtText(q)) : q.last === 'miss' ? T('play.build.miss') : ''}</p>${score}<p id="audioFb" class="caption" role="status" aria-live="polite"></p>
<div class="row">${q.done ? `<button class="btn btn--quiet" data-act="hearword">${ic('speaker')}${T('word.hear')}</button><button class="btn btn--accent" data-act="again">${T('play.next')}</button>` : `<button class="btn btn--quiet" data-act="bundo"${q.placed.length ? '' : ' disabled'}>${ic('undo')}${T('play.build.undo')}</button>`}</div>`);
  }
  if (G.g === 'count') {
    const q = G.q ??= makeCount(p.age, { avoid: G.seen ??= [] });
    if (!G.seen.includes(q.ans)) { G.seen.push(q.ans); if (G.seen.length > 4) G.seen.shift(); }
    return render(`${head(T('play.count.title'))}<p>${T('play.count.instr')}</p>
<ul class="count-pics" aria-label="${T('play.count.pics')}">${q.items.map(() => `<li>${q.pic}</li>`).join('')}</ul>
<div class="opts">${q.opts.map(o => `<button class="opt" data-act="cnt" data-o="${o}"${q.done ? ' disabled' : ''}>${o}</button>`).join('')}</div>
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.yes') : q.miss ? T('play.notThat') : ''}</p>${score}${q.done ? `<div class="row"><button class="btn btn--accent" data-act="again">${T('play.next')}</button></div>` : ''}`);
  }
  if (G.g === 'sums') {
    const q = G.q ??= makeSum(p.age, { avoid: G.seen ??= [] });
    if (!G.seen.includes(q.key)) { G.seen.push(q.key); if (G.seen.length > 5) G.seen.shift(); }
    const sign = q.op === '+' ? '+' : '\u2212', grp = n => `<span class="sum-grp" aria-hidden="true">${Array.from({ length: n }, () => '🍎').join('')}</span>`;
    return render(`${head(T('play.sums.title'))}<p>${T('play.sums.instr')}</p>
<div class="sum-eq" dir="ltr" role="img" aria-label="${q.a} ${sign} ${q.b} = ?"><span class="sum-n">${q.a}</span><span class="sum-n">${sign}</span><span class="sum-n">${q.b}</span><span class="sum-n">=</span><span class="sum-n">${q.done ? q.ans : '?'}</span></div>
<div class="sum-pics">${q.op === '+' ? grp(q.a) + '<span aria-hidden="true">+</span>' + grp(q.b) : grp(q.a)}</div>
<div class="opts">${q.opts.map(o => `<button class="opt" data-act="sum" data-o="${o}"${q.done ? ' disabled' : ''}>${o}</button>`).join('')}</div>
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.yes') : q.miss ? T('play.notThat') : ''}</p>${score}${q.done ? `<div class="row"><button class="btn btn--accent" data-act="again">${T('play.next')}</button></div>` : ''}`);
  }
  if (G.g === 'listen') {
    const lg = listenGroups(code);
    if (!lg.length) return render(`${head(T('play.listen.title'))}<p class="notice" role="status">${esc(T('play.listen.nosound', { lang: langName(code) }))}</p>`);
    const q = G.q ??= makeChoice(lg); if (!q) return none(T('play.listen.title'));
    return render(`${head(T('play.listen.title'))}<p>${T('play.listen.instr')}</p><div class="row"><button class="btn btn--accent" data-act="hear">${ic('speaker')}${T('play.hear')}</button></div><p id="audioFb" class="caption" role="status" aria-live="polite"></p>${opts(q)}
<p class="feedback ${q.done ? 'ok' : ''}" role="status" aria-live="polite">${q.done ? T('play.listen.yes') : q.miss ? T('play.listen.miss') : ''}</p>${q.done ? `<div class="row"><button class="btn" data-act="again">${T('tool.next')}</button></div>` : ''}${score}`);
  }
  if (G.g === 'pop') {
    const q = G.q ??= makePop(groups, p.age); if (!q) return none(T('play.pop.title'));
    return render(`${head(T('play.pop.title'))}<p class="pop-ask">${T('play.pop.find')} <b class="pop-target" lang="${code}" dir="${l.direction}" ${font}>${esc(q.ans)}</b></p>
<div class="bubbles" dir="${l.direction}">${q.items.map((c, i) => `<button class="bubble-btn${q.popped.has(i) ? ' popped' : ''}" data-act="bubble" data-i="${i}" lang="${code}" ${font}${q.popped.has(i) ? ` disabled aria-label="${T('a11y.popped')}"` : ''} data-tone="${i % 5}">${q.popped.has(i) ? ic('check') : esc(c)}</button>`).join('')}</div>
<p class="feedback ${q.done ? 'ok' : ''}" id="fb" role="status" aria-live="polite">${q.done ? T('play.pop.done') : q.last === 'miss' ? T('play.pop.miss') : ''}</p>${q.done ? `<div class="row"><button class="btn" data-act="again">${T('play.again')}</button></div>` : ''}`);
  }
  if (G.g === 'order') {
    const q = G.q ??= makeOrder(groups, p.age); if (!q) return none(T('play.order.title'));
    return render(`${head(T('play.order.title'))}<p>${T('play.order.instr')}</p>
<div class="seq slots" dir="${l.direction}" lang="${code}" ${font}>${q.run.map((c, k) => (k < q.placed ? `<span class="filled">${esc(c)}</span>` : `<span class="gap" aria-label="${T('a11y.gap')}">${' '}</span>`)).join('')}</div>
<div class="opts" dir="${l.direction}">${q.tiles.map(c => { const used = q.run.indexOf(c) < q.placed; return `<button class="opt" data-act="tile" data-o="${esc(c)}" lang="${code}" ${font}${used ? ' disabled' : ''}>${esc(c)}</button>`; }).join('')}</div>
<p class="feedback ${q.done ? 'ok' : ''}" id="fb" role="status" aria-live="polite">${q.done ? T('play.order.done') : q.last === 'miss' ? T('play.order.miss') : ''}</p>${q.done ? `<div class="row"><button class="btn" data-act="again">${T('play.again')}</button></div>` : ''}`);
  }
  const m = G.m ??= createGame(buildDeck(chars(code), pairsForAge(p.age)));
  if (m.open.length === 2) resolveMiss(m); // leaving mid-miss cancels the flip-back timer; without this the deck would ignore every tap
  render(`${head(T('play.pairs.title'))}<p>${T('play.pairs.instr')}</p><div class="deck" id="deck" dir="${l.direction}">${m.deck.map((c, k) => `<button class="cardface" data-act="card" data-i="${k}" lang="${code}" ${font}></button>`).join('')}</div><p id="fb" class="feedback" role="status" aria-live="polite"></p><div id="after" class="row"></div>`);
  paintDeck();
}
function paintDeck() {
  const g = app.ui.game.m; view.querySelectorAll('.cardface').forEach((b, k) => { const c = g.deck[k], up = g.open.includes(k) || g.matched.has(c.ch);
    b.dataset.up = up ? '1' : '0'; b.dataset.done = g.matched.has(c.ch) ? '1' : '0'; b.textContent = up ? c.ch : ''; b.setAttribute('aria-label', up ? T('a11y.letter', { c: c.ch }) : T('a11y.cardDown', { n: k + 1 })); });
}

export const actions = {
  game(b) { app.ui.game = { g: b.dataset.g, ok: 0, n: 0 }; sound('tap'); vPlay(); },
  games() { app.ui.game = null; vPlay(); },
  again() { app.ui.game.q = null; app.ui.game.m = null; vPlay(); },
  newdeck() { app.ui.game.m = null; vPlay(); },
  hear() { const q = app.ui.game.q; play('name', lang(), q.ans, { say: t => { const f = $('#audioFb'); if (f) f.textContent = t; } }); },
  hearword() { const q = app.ui.game.q; if (q?.word) play('word', lang(), q.ans, { text: q.word, say: t => { const f = $('#audioFb'); if (f) f.textContent = t; } }); },
  opt(b) {
    const G = app.ui.game, q = G.q; if (q.done) return;
    if (b.dataset.o === q.ans) { q.done = 1; G.n++; if (!q.miss) { G.ok++; recognised(q.ans); } finished(); vPlay(); celebrate(); if (q.word) actions.hearword(); }
    else { q.miss = 1; sound('gentle'); vPlay(); }
  },
  btile(b) {
    const G = app.ui.game, q = G.q, r = placeBuild(q, +b.dataset.i); if (r === 'ignored') return;
    q.last = r;
    if (r === 'done') { G.n++; if (!q.miss) G.ok++; finished(); vPlay(); celebrate(); return actions.hearword(); }
    sound(r === 'miss' ? 'gentle' : 'pop'); vPlay();
  },
  bundo() { const q = app.ui.game.q; if (undoBuild(q)) { q.last = ''; sound('tap'); vPlay(); } },
  cnt(b) {
    const G = app.ui.game, q = G.q, r = answerCount(q, +b.dataset.o); if (r === 'ignored') return;
    if (r === 'done') { G.n++; if (!q.miss) G.ok++; finished(); vPlay(); return celebrate(); }
    sound('gentle'); vPlay();
  },
  sum(b) {
    const G = app.ui.game, q = G.q, r = answerSum(q, +b.dataset.o); if (r === 'ignored') return;
    if (r === 'done') { G.n++; if (!q.miss) G.ok++; finished(); vPlay(); return celebrate(); }
    sound('gentle'); vPlay();
  },
  bubble(b) {
    const q = app.ui.game.q, r = popBubble(q, +b.dataset.i); if (r === 'ignored') return;
    q.last = r;
    if (r === 'done') { if (!q.miss) recognised(q.ans); finished(); vPlay(); return celebrate(); }
    sound(r === 'miss' ? 'gentle' : 'pop'); vPlay(); view.querySelector(`.bubble-btn[data-i="${b.dataset.i}"]:not(:disabled)`)?.classList.add('shake');
  },
  tile(b) {
    const q = app.ui.game.q, r = placeTile(q, b.dataset.o); if (r === 'ignored') return;
    q.last = r;
    if (r === 'done') { finished(); vPlay(); return celebrate(); }
    sound(r === 'miss' ? 'gentle' : 'pop'); vPlay();
  },
  card(b) {
    const g = app.ui.game.m, r = pick(g, +b.dataset.i); if (r.event === 'ignored') return; paintDeck(); sound('tap');
    if (r.event === 'miss') app.ui.timers.push(setTimeout(() => { resolveMiss(g); paintDeck(); }, 900));
    if (r.event === 'match' && r.done) { finished(); $('#fb').textContent = T('play.pairs.done', { moves: g.moves }); $('#fb').classList.add('ok'); $('#after').innerHTML = `<button class="btn" data-act="newdeck">${T('play.again')}</button>`; celebrate(true); }
    else if (r.event === 'match') sound('good');
  },
};
export const changes = { gl(t) { app.ui.lang = t.value; activeProfile(app.S).language = t.value; app.ui.game = null; persist(); vPlay(); } };
