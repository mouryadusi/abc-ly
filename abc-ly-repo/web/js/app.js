// ABC LY web app: start-up, routing and events. Screens are in ./screens; learning rules are in ../../src.
import { record } from '../../src/progress/diag.js';
import { app, view, T, store, persist, go, today, activeProfile, applyTheme, applyUi, cleanup, CODES, UI_LANGS, ic } from './core.js';
import { load } from '../../src/progress/store.js';
import { validateLanguage } from '../../src/content/validate.js';
import { validateWords } from '../../src/content/words.js';
import { isApproved, frameMatches } from '../../src/engine/strokes.js';
import { addSeconds } from '../../src/progress/activity.js';
import { timeUp } from '../../src/controls/controls.js';
import { loadClipIndex, voicesReady } from './audio.js';
import * as onboarding from './screens/onboarding.js';
import * as home from './screens/home.js';
import * as lesson from './screens/lesson.js';
import * as play from './screens/play.js';
import * as rewards from './screens/rewards.js';
import * as finish from './screens/finish.js';
import * as gate from './screens/gate.js';
import * as parent from './screens/parent.js';
import { lipi } from './art/mascot.js';

const ROUTES = {
  welcome: () => onboarding.openOnboarding(false), add: () => onboarding.openOnboarding(true), home: home.vHome, letter: lesson.vLetter,
  play: play.vPlay, finish: finish.vFinish, rewards: rewards.vRewards, gate: gate.vGate, parent: parent.vParent, break: gate.vBreak,
};
const CHILD_ROUTES = ['home', 'letter', 'play', 'rewards', 'finish'];
// Object.hasOwn: a hash such as #constructor must not count as a route (it used to stop the time limit from counting).
const routeName = () => { const r = location.hash.slice(1); return Object.hasOwn(ROUTES, r) ? r : 'home'; };

const names = () => (app.S?.profiles ?? []).map(p => p.name);
const note = (e, where) => { try { record(store, e, { where, names: names() }); } catch { /* diagnostics must never break the app */ } };
window.addEventListener('error', e => note(e.error ?? e.message, 'error'));
window.addEventListener('unhandledrejection', e => note(e.reason ?? 'rejected promise', 'promise'));
// If a screen throws, the child sees a calm message and a retry button, not a blank page. Saved data is untouched.
function route() {
  try { routeInner(); } catch (e) {
    note(e, 'route:' + routeName());
    try { view.innerHTML = `<section class="hero"><h1>${T('err.title')}</h1><p class="lede">${T('err.body')}</p><div class="row"><button class="btn" type="button" data-go="home">${T('err.retry')}</button></div></section>`; } catch { /* nothing more to do */ }
  }
}
function routeInner() {
  const r = routeName(), p = activeProfile(app.S);
  if (!p && r !== 'welcome') return go('welcome');
  // First-run setup is over once a child exists; adding another goes through the gate (Back included).
  if (p && r === 'welcome') return location.replace('#home');
  // "add" is part of the grown-up area, so passing the gate carries over to it.
  if (r !== 'parent' && r !== 'gate' && r !== 'add') { app.ui.gate = false; app.ui.forgot = false; app.ui.voiceOpen = false; app.ui.voiceMsg = ''; app.ui.importMsg = null; app.ui.editOpen = false; app.ui.confirm = ''; app.ui.rec?.stop(); app.ui.dc = null; }
  if (r !== 'welcome' && r !== 'add') app.ui.ob = null;
  if (r === 'add' && !app.ui.gate) return go('gate'); // adding a child is a grown-up task
  if (r === 'parent' && !app.ui.gate) return go('gate');
  if (p && CHILD_ROUTES.includes(r) && timeUp(app.S, p.id, today())) return go('break');
  ROUTES[r]();
}
app.route = route;

// ---------- boot ----------
const topbar = '<header class="topbar"><div class="brand"><img src="assets/logo.svg" alt=""><span dir="ltr">ABC LY</span></div></header>';
const optional = async url => { try { const r = await fetch(url); return r.ok ? await r.json() : null; } catch { return null; } };
const stage = s => window.__abcly?.stage(s);   // start-up stage, shown by boot-guard.js if the app fails to start
async function boot() {
  stage('storage'); app.S = load(store); applyTheme(); applyUi(); stage('content');
  view.innerHTML = `${topbar}<main class="content loading" aria-busy="true">${lipi('think')}<p class="caption" role="status">${T('load.busy')}</p><div class="tiles">${'<div class="skeleton sk-tile"></div>'.repeat(12)}</div></main>`;
  // One wave of requests: lessons, words and stroke files for every language start together (the build also preloads them),
  // instead of lessons first and extras only after they arrive.
  const extras = CODES.map(c => Promise.all([optional(`../content/words/${c}.json`), optional(`../content/strokes/${c}.json`)]));
  try {
    const all = await Promise.all(CODES.map(async c => { const r = await fetch(`../content/${c}.json`); if (!r.ok) throw new Error(c); return r.json(); }));
    for (const l of all) { const e = validateLanguage(l); if (e.length) throw new Error(e[0]); app.LANGS[l.code] = l; }
  } catch (e) {
    note(e, 'boot-content');
    view.innerHTML = `${topbar}<main class="content"><section class="hero">${lipi('think')}<h1>${T('err.loadTitle')}</h1><p class="lede">${T('err.loadBody')}</p><div><button class="btn" data-act="retry">${ic('refresh')}${T('act.retry')}</button></div></section></main>`; return;
  }
  stage('extras');
  // Extras: lessons still work if these are missing. Stroke data is used only when it carries a valid approval.
  await Promise.all(CODES.map(async (c, i) => {
    const [w, s] = await extras[i];
    if (w && validateWords(app.LANGS[c], w).length === 0) app.WORDS[c] = w;
    app.STROKES[c] = new Map((Array.isArray(s?.strokeSets) ? s.strokeSets : []).filter(x => isApproved(x) && frameMatches(x, app.LANGS[c])).map(x => [x.char, x]));
  }));
  stage('audio-index'); voicesReady(); await loadClipIndex(); stage('screen');
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  navigator.storage?.persist?.().then(v => { app.persisted = !!v; }).catch(() => {}); // ask the browser not to clear our data
  route();
  startClock(); window.__abcly?.booted();
  // Inside the iOS app every file is already bundled, and WKWebView does not run service workers on its custom scheme.
  if ('serviceWorker' in navigator && !app.native) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* offline support is optional */ });
}
// Counts practice time only while a learning screen is visible and someone has touched it recently.
export const TICK = 5, IDLE_MS = 90_000;
let lastInput = Date.now(), clock;
function startClock() {
  clearInterval(clock);
  clock = setInterval(() => {
    lockIfIdle();
    const p = app.S && activeProfile(app.S), r = routeName();
    if (!p || !CHILD_ROUTES.includes(r) || document.visibilityState !== 'visible' || Date.now() - lastInput > IDLE_MS) return;
    addSeconds(app.S, p.id, today(), TICK); persist();
    if (timeUp(app.S, p.id, today())) go('break');
  }, TICK * 1000);
}
// The grown-ups area locks again after 5 minutes without a touch, and whenever the app goes to the background.
export const GATE_IDLE_MS = 5 * 60_000;
function lockGate() { if (!app.ui.gate) return; app.ui.gate = false; if (['parent', 'add'].includes(routeName())) go('gate'); }
function lockIfIdle() { if (app.ui.gate && Date.now() - lastInput > GATE_IDLE_MS) lockGate(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') lockGate(); });
// Another tab or window changed the saved data: take its version instead of overwriting it with ours later.
addEventListener('storage', e => {
  if (e.storageArea !== localStorage || (e.key !== null && e.key !== 'abcly:v2')) return;
  if (!app.S || Object.keys(app.LANGS).length !== CODES.length) return;
  app.S = load(store); applyTheme(); applyUi(); route();
});
for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { lastInput = Date.now(); }, { passive: true });

// ---------- events ----------
const screens = [onboarding, home, lesson, play, finish, gate, parent];
const merge = key => Object.assign({}, ...screens.map(m => m[key] ?? {}));
const actions = merge('actions'), submits = merge('submits');
// "who" appears on home and the break screen; "erase" in a lesson is the rubber, "erase-all" wipes the device.
const changes = merge('changes');
view.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-act]'); if (!b || b.disabled) return;
  if (b.dataset.go === 'play') app.ui.game = null; // the Play button always opens the list of games
  if (b.dataset.go) return go(b.dataset.go);
  if (b.dataset.act === 'retry') return boot().catch(failBoot);
  actions[b.dataset.act]?.(b, e);
});
view.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'ui' && !view.querySelector('.panel')) { // first-run app language chooser
    if (!UI_LANGS.includes(t.value)) return;
    app.S.prefs.ui = t.value; applyUi(); persist(); route(); return view.querySelector('#uipick')?.focus();
  }
  changes[t.name]?.(t);
});
const inputs = merge('inputs');
view.addEventListener('input', e => inputs[e.target.id]?.(e.target));
view.addEventListener('submit', e => { e.preventDefault(); submits[e.target.id]?.(e.target); });
addEventListener('hashchange', () => { cleanup(); app.audioStop?.(); if (app.S && Object.keys(app.LANGS).length === CODES.length) route(); });
// Test hook: only on a developer's own machine in a browser. Never in the installed app or on a hosted site (it would expose saved data and the PIN hash).
if (!app.native && ['localhost', '127.0.0.1'].includes(location.hostname)) window.__t = { state: () => app.S, game: () => app.ui.game };
function failBoot(e) { note(e, 'boot'); window.__abcly?.fail(e); }
boot().catch(failBoot);
