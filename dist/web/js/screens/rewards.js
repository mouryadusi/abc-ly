// The sticker book and badges. Both come from real writing progress; nothing is bought, timed or lost.
import { app, esc, ic, T, page, langName, groupTitle, activeProfile } from '../core.js';
import { STICKERS, totalStars, nextSticker } from '../../../src/learning/rewards.js';
import { earned } from '../../../src/learning/achievements.js';
import { sticker } from '../art/stickers.js';
import { lipi } from '../art/mascot.js';

export function badgeText(b) {
  const v = { ...(b.vars || {}) };
  if (v.code) { v.lang = langName(v.code); if (v.gi !== undefined) v.group = groupTitle(v.code, v.gi); }
  const k = 'badge.' + b.key;
  return { title: T(k + '.title', v), detail: T(k + '.detail', v) };
}
export const badgeList = (badges, detailed = false) => `<ul class="badges">${badges.map(b => { const t = badgeText(b); return `<li class="badge" title="${esc(t.detail)}">${ic('star')}<span>${esc(t.title)}${detailed ? `<small>${esc(t.detail)}</small>` : ''}</span></li>`; }).join('')}</ul>`;

export function vRewards() {
  const S = app.S, p = activeProfile(S), total = totalStars(S.progress[p.id]), ns = nextSticker(total), badges = earned(S.progress[p.id], app.LANGS);
  const prevNeed = [...STICKERS].reverse().find(s => s.need <= total)?.need ?? 0;
  page(`<div class="row"><button class="btn btn--quiet" data-go="home">${ic('back')}${T('act.back')}</button></div>
<section class="reward-hero" aria-labelledby="rh">${lipi(total ? 'cheer' : 'happy', { colour: p.buddy })}<div><h1 id="rh">${T('rewards.title')}</h1><p class="big-stars">${ic('star')}<span>${T('a11y.stars', { n: total })}</span></p>
${ns ? `<div class="bar" role="img" aria-label="${esc(T('home.starsToGo', { n: ns.left }))}"><i style="width:${Math.round(100 * (total - prevNeed) / (ns.need - prevNeed))}%"></i></div><p class="caption">${T('home.starsToGo', { n: ns.left })}</p>` : `<p class="caption">${T('rewards.allDone')}</p>`}</div></section>
<ul class="stickers section">${STICKERS.map(s => { const open = total >= s.need; return `<li class="sticker-slot" data-open="${open ? 1 : 0}"><span class="sticker${open ? '' : ' locked'}">${sticker(s.id)}</span><b>${open ? T('sticker.' + s.id) : ic('lock')}</b><small>${open ? `<span class="visually-hidden">${T('rewards.collected')}</span>` : T('rewards.needs', { n: s.need })}</small></li>`; }).join('')}</ul>
<p class="caption">${T('rewards.how')}</p>
<section class="section" aria-labelledby="bg"><h2 id="bg">${T('home.badges')}</h2>${badges.length ? badgeList(badges, true) : `<p class="caption">${T('home.noBadges')}</p>`}</section>`, { tab: 'home', kind: 'child' });
}
