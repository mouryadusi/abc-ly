// The child's home: their language world, one clear "keep going" button, today's short plan and the
// letter journey. Everything shown is computed from saved progress.
import { app, esc, ic, T, TP, page, persist, today, chars, lang, fontOf, worldName, groupTitle, activeProfile, stars3, CODES } from '../core.js';
import { noteRecent } from '../../../src/i18n/catalog.js';
import { summarize } from '../../../src/progress/store.js';
import { readDay } from '../../../src/progress/activity.js';
import { todayPlan, nextActivity, stars } from '../../../src/learning/journey.js';
import { totalStars, nextSticker } from '../../../src/learning/rewards.js';
import { earned } from '../../../src/learning/achievements.js';
import { lipi } from '../art/mascot.js';
import { scene } from '../art/scenes.js';
import { sticker } from '../art/stickers.js';
import { openLetter } from './lesson.js';
import { badgeList } from './rewards.js';

function planArgs() {
  const p = activeProfile(app.S), code = lang(), day = today();
  return { chars: chars(code), progress: app.S.progress[p.id]?.[code] ?? {}, age: p.age, today: day, log: readDay(app.S, p.id, day) };
}
export function vHome() {
  app.ui.rq = [];
  const S = app.S, p = activeProfile(S), code = lang(), l = app.LANGS[code], cs = chars(code), args = planArgs();
  const sm = summarize(S, p.id, cs, code, args.today), P = args.progress, plan = todayPlan(args), act = nextActivity(args), badges = earned(S.progress[p.id], app.LANGS);
  const total = totalStars(S.progress[p.id]), ns = nextSticker(total);
  const target = act.target;
  const glyph = target ? `<span class="go-glyph" lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)}">${esc(target)}</span>` : '';
  const goLabel = { review: 'home.go.review', learn: P[target]?.seen ? 'home.go.continue' : 'home.go.learn', play: 'home.go.play', done: 'home.go.more' }[act.type];
  const speech = act.type === 'done' ? T('home.say.done') : act.type === 'review' ? T('home.say.review') : act.type === 'play' ? T('home.say.play') : T('home.say.learn');
  const stepText = s => s.id === 'review' ? (s.done ? T('plan.review.done') : TP('rev', s.count))
    : s.id === 'learn' ? T('plan.learn', { n: s.count, total: s.goal }) : T(s.done ? 'plan.play.done' : 'plan.play');
  const stepIcon = { review: 'refresh', learn: 'pencil', play: 'play' };

  page(`<section class="stage-hero world-${code}" aria-labelledby="hello">
${scene(code)}
<div class="hero-top"><p class="world-name">${worldName(code)}</p><h1 id="hello">${esc(T('home.hello', { name: p.name }))}</h1></div>
<div class="hero-buddy">${lipi(act.type === 'done' ? 'cheer' : 'wave', { colour: p.buddy })}<p class="bubble">${speech}</p></div>
</section>
<button class="go-card" data-act="continue">${glyph || `<span class="go-glyph">${ic(act.type === 'play' ? 'play' : 'star')}</span>`}<span class="go-text"><b>${T(goLabel)}</b><small>${act.type === 'learn' ? T('stage.' + ['discover', 'trace', 'guided', 'memory'][act.stage]) : T('home.go.sub.' + act.type)}</small></span>${ic('next')}</button>
<fieldset class="world-switch"><legend class="visually-hidden">${T('a11y.language')}</legend><div class="chips">${CODES.map(c => `<label class="chip lang-chip world-${c}"><input type="radio" name="hl" value="${c}"${c === code ? ' checked' : ''}><span><span lang="${c}" dir="${app.LANGS[c].direction}" style="font-family:${fontOf(app.LANGS[c])}">${esc(app.LANGS[c].nativeName)}</span></span></label>`).join('')}</div></fieldset>
${S.profiles.length > 1 ? `<div class="chips section" role="group" aria-label="${T('a11y.who')}">${S.profiles.map(q => `<label class="chip"><input type="radio" name="who" value="${q.id}"${q.id === p.id ? ' checked' : ''}><span>${esc(q.name)}</span></label>`).join('')}</div>` : ''}
<div class="home-grid section">
<section class="card today" aria-labelledby="pt"><h2 id="pt">${T('rev.title')}</h2>
<ol class="plan">${plan.map(s => `<li data-done="${s.done ? 1 : 0}"><span class="plan-mark">${ic(s.done ? 'check' : stepIcon[s.id])}</span><span>${esc(stepText(s))}<span class="visually-hidden"> ${T(s.done ? 'plan.isDone' : 'plan.isOpen')}</span></span></li>`).join('')}</ol>
${sm.due.length ? `<button class="btn btn--accent" data-act="revise">${ic('refresh')}${T('rev.start')}</button>` : ''}</section>
<button class="card next-sticker" data-go="rewards">${ns ? `<span class="sticker locked">${sticker(ns.id)}</span><span><b>${T('home.nextSticker')}</b><small>${T('home.starsToGo', { n: ns.left })}</small></span>` : `<span class="sticker">${sticker('rainbow')}</span><span><b>${T('rewards.allDone')}</b></span>`}</button></div>
<div class="journey">${l.groups.map((g, gi) => { const done = g.characters.filter(c => stars(P[c]) > 0).length; return `<section class="section group" aria-labelledby="g${gi}"><div class="group-head"><h2 id="g${gi}">${esc(groupTitle(code, gi))}</h2><span class="group-count" aria-label="${esc(T('a11y.meter', { t: T('m.traced'), n: done, total: g.characters.length }))}" role="img"><bdi>${done}/${g.characters.length}</bdi></span></div>
<div class="tiles" dir="${l.direction}">${g.characters.map(c => { const r = P[c] || {}, n = stars(r), st = n === 3 ? 'mastered' : r.seen ? 'started' : 'new';
  return `<button class="tile${c === target ? ' is-next' : ''}" data-act="open" data-c="${esc(c)}" data-state="${st}" aria-label="${esc(T(st === 'mastered' ? 'a11y.letterMastered' : st === 'started' ? 'a11y.letterStarted' : 'a11y.letter', { c }))}"><span class="tile-glyph" lang="${code}" style="font-family:${fontOf(l)}">${esc(c)}</span>${stars3(n)}${st !== 'new' ? `<svg class="ic mark" aria-hidden="true"><use href="#i-${n === 3 ? 'star' : 'check'}"/></svg>` : ''}</button>`; }).join('')}</div></section>`; }).join('')}</div>
<section class="section" aria-labelledby="bd"><h2 id="bd">${T('home.badges')}</h2>${badges.length ? badgeList(badges) : `<p class="caption">${T('home.noBadges')}</p>`}</section>`, { tab: 'home', kind: 'child' });
}
export const actions = {
  open: b => openLetter(b.dataset.c, 0),
  revise() {
    const p = activeProfile(app.S), code = lang();
    app.ui.rq = summarize(app.S, p.id, chars(code), code, today()).due;
    if (app.ui.rq.length) openLetter(app.ui.rq[0], 3);
  },
  continue() {
    const a = nextActivity(planArgs());
    if (a.type === 'review') return actions.revise();
    if (a.target && a.type !== 'play') return openLetter(a.target, a.stage ?? 0);
    app.ui.game = null; location.hash = '#play';
  },
};
export const changes = {
  hl(t) { app.ui.lang = t.value; activeProfile(app.S).language = t.value; noteRecent(app.S.prefs, t.value); app.ui.game = null; persist(); vHome(); },
  who(t) { app.S.active = t.value; app.ui.lang = null; app.ui.game = null; app.ui.ch = null; app.S.last = null; persist(); app.route(); },
};
