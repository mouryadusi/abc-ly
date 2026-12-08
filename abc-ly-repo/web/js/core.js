// Shared state and page shell for every screen. Learning rules live in ../../src (unit-tested, no DOM).
import { save, load, takeConflict, activeProfile } from '../../src/progress/store.js';
import { totalStars } from '../../src/learning/rewards.js';
import { localDay } from '../../src/learning/srs.js';
import { tp as tpl, t as tr, DIR, UI_LANGS, NATIVE } from '../../src/i18n/strings.js';
import { lipi } from './art/mascot.js';
export { DIR, UI_LANGS, NATIVE, activeProfile };

export const CODES = ['en', 'te', 'hi', 'ar'];
// What exists for each language right now; the directory derives every status from this, never from a list of claims.
export const langCtx = () => ({ ui: new Set(UI_LANGS), learning: new Set(CODES), review: {}, strokes: Object.fromEntries(CODES.map(c => [c, { approved: app.STROKES[c]?.size ?? 0, total: chars(c).length }])) }); // review status is shown on the coverage dashboard, not in the app
// True inside the Capacitor iOS shell (it injects window.Capacitor); false in a browser.
const native = !!(globalThis.Capacitor?.isNativePlatform?.() || location.protocol === 'capacitor:');
export const app = {
  native, S: null, LANGS: {}, WORDS: {}, STROKES: {}, clips: new Set(),
  ui: { lang: null, gate: false, ch: null, stage: 0, rq: [], game: null, writer: null, timers: [], confirm: '', pc: null, pl: null, saveFail: false, ob: null, colour: 1 },
  route: () => {},
};
export const view = document.getElementById('view');
export const $ = s => view.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Direction arrows mirror in right-to-left layouts (see .ic--dir in app.css).
export const ic = n => `<svg class="ic${n === 'back' || n === 'next' ? ' ic--dir' : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const today = () => localDay();
export const chars = c => app.LANGS[c].groups.flatMap(g => g.characters);
export const fontOf = l => `'${l.font}',sans-serif`;
export const lang = () => (app.ui.lang && app.LANGS[app.ui.lang] ? app.ui.lang : activeProfile(app.S).language);
// Reading window.localStorage itself can throw when site data is blocked; the app then runs from memory for the session and says so.
export const store = (() => { try { const s = window.localStorage; s.getItem('abcly:probe'); return s; } catch { const m = new Map(); app.memoryOnly = true; return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; } })();
export const persist = () => {
  app.ui.saveFail = !save(store, app.S);
  if (takeConflict()) { app.S = load(store); app.ui.saveFail = false; app.route?.(); }   // another tab saved first: continue from its data
};
export const go = r => { if (location.hash === '#' + r) app.route(); else location.hash = '#' + r; };
// Interface language (separate from the language being learned). Draft translations: see docs/I18N.md.
export const uiLang = () => (app.S && UI_LANGS.includes(app.S.prefs.ui) ? app.S.prefs.ui : 'en');
export const T = (k, v) => tr(uiLang(), k, v);
export const TP = (k, n, v) => tpl(uiLang(), k, n, v); // count-dependent text, with the language's own plural forms
export const langName = c => T('langname.' + c);
export const worldName = c => T('world.' + c);
export const groupTitle = (c, gi) => T(`group.${c}.${gi}`);
// Number ranges such as 5–6 must keep their left-to-right order inside right-to-left text (Arabic).
export const rng = a => (DIR[uiLang()] === 'rtl' ? '⁦' + a + '⁩' : a);
export const applyUi = () => { document.documentElement.lang = uiLang(); document.documentElement.dir = DIR[uiLang()]; };
export const applyTheme = () => {
  const root = document.documentElement, t = app.S.prefs.theme;
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
  root.dataset.calm = app.S.prefs.calm ? '1' : '0';
};
export const langChips = (name, cur) => `<div class="chips" role="group" aria-label="${T('a11y.language')}">${CODES.map(c => `<label class="chip"><input type="radio" name="${name}" value="${c}"${c === cur ? ' checked' : ''}><span lang="${c}" dir="${app.LANGS[c].direction}" style="font-family:${fontOf(app.LANGS[c])}">${esc(app.LANGS[c].nativeName)}</span></label>`).join('')}</div>`;
export const stars3 = n => `<span class="stars3" data-n="${n}" aria-hidden="true">${[0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 24"><use href="#i-star"/></svg>`).join('')}</span>`;
export const avatar = p => `<span class="avatar">${lipi('happy', { colour: p.buddy ?? 'indigo' })}</span>`;

export function cleanup() {
  app.ui.timers.splice(0).forEach(clearTimeout); app.ui.writer?.destroy(); app.ui.writer = null;
}
export function page(inner, { tab = '', nav = true, kind = '', top = true, stay = false } = {}) {
  const y = scrollY; cleanup();
  const S = app.S, p = S && activeProfile(S), total = p ? totalStars(S.progress[p.id]) : 0;
  const tb = (r, i, t) => `<button class="tab" data-go="${r}"${tab === r ? ' aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`;
  view.dataset.kind = kind;
  view.innerHTML = `<header class="topbar"${top ? '' : ' data-minimal'}>${p && nav ? `<button class="brand" type="button" data-go="home" aria-label="${esc(T('nav.learn'))}"><img src="assets/logo.svg" alt="" draggable="false"><span dir="ltr">ABC LY</span></button>` : '<div class="brand"><img src="assets/logo.svg" alt="" draggable="false"><span dir="ltr">ABC LY</span></div>'}${p ? `<div class="who-wrap">
<button class="starpill" data-go="rewards" aria-label="${esc(T('a11y.stars', { n: total }))}">${ic('star')}<b aria-hidden="true">${total}</b></button>
<div class="who">${avatar(p)}<span class="who-name">${esc(p.name)}</span></div></div>` : ''}</header>
<main class="content">${S && app.ui.saveFail ? `<p class="notice" role="status">${T('notice.saveFail')}</p>` : ''}${inner}</main>
${nav ? `<nav class="tabs" aria-label="${T('a11y.main')}">${tb('home', 'learn', T('nav.learn'))}${tb('play', 'play', T('nav.play'))}${tb('parent', 'lock', T('nav.parent'))}</nav>` : ''}`;
  // A new screen starts at the top with focus on its heading. An update inside the same screen (a game answer) keeps the scroll
  // position and moves focus to the result line, so a screen reader reads it and a keyboard user keeps their place.
  if (stay) {
    scrollTo(0, y);
    const r = [...view.querySelectorAll('.feedback')].find(x => x.textContent.trim());
    const t = r ?? view.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    return;
  }
  const h = view.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } scrollTo(0, 0);
}
