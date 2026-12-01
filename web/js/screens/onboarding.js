// First run and "add a child": one short step per screen. The first screen starts with the app language,
// so a grown-up can read everything that follows.
import { app, view, $, esc, ic, T, page, persist, go, rng, fontOf, worldName, uiLang, UI_LANGS, NATIVE, CODES } from '../core.js';
import { createProfile, cleanName, AGE_BANDS, BUDDIES } from '../../../src/progress/store.js';
import { planFor } from '../../../src/learning/journey.js';
import { lipi } from '../art/mascot.js';
import { scene } from '../art/scenes.js';
import { sound } from '../fx.js';

const stepsFor = adding => (adding ? ['name', 'age', 'world'] : ['hello', 'promise', 'name', 'age', 'world']);
export function openOnboarding(adding) {
  app.ui.ob ??= null;
  if (!app.ui.ob || app.ui.ob.adding !== adding) app.ui.ob = { adding, step: 0, name: '', age: '5-6', language: 'en', buddy: BUDDIES[app.S.profiles.length % BUDDIES.length] };
  render();
}
const uiSelect = () => `<div class="field ui-pick"><label for="uipick"><b>${T('parent.uiLang')}</b></label><select id="uipick" name="ui">${UI_LANGS.map(c => `<option value="${c}" lang="${c}"${uiLang() === c ? ' selected' : ''}>${esc(NATIVE[c])}</option>`).join('')}</select></div>`;
const promise = (icon, k) => `<li><span class="promise-icon">${ic(icon)}</span><div><b>${T('ob.promise.' + k + '.title')}</b><p>${T('ob.promise.' + k + '.body')}</p></div></li>`;

function body(step, o) {
  const first = !app.S.profiles.length;
  if (step === 'hello') return `<div class="ob-art world-hero">${scene('te')}${lipi('wave', { cls: 'ob-lipi' })}</div>
<h1 id="h">${T('welcome.first.title')}</h1><p class="lede">${T('welcome.first.lede')}</p>${uiSelect()}`;
  if (step === 'promise') return `${lipi('happy', { cls: 'ob-small' })}<h1 id="h">${T('ob.promise.title')}</h1>
<ul class="promises">${promise('shield', 'private')}${promise('heart', 'calm')}${promise('check', 'honest')}</ul>`;
  if (step === 'name') return `${lipi('happy', { colour: o.buddy, cls: 'ob-small' })}<h1 id="h">${T(first ? 'ob.name.title' : 'welcome.add.title')}</h1><p class="lede">${T(first ? 'ob.name.lede' : 'welcome.add.lede')}</p>
<div class="field"><label for="nm"><b>${T('setup.name')}</b></label><input id="nm" name="nm" type="text" maxlength="40" autocomplete="off" enterkeyhint="next" value="${esc(o.name)}" aria-describedby="err"></div>
<fieldset><legend>${T('ob.buddy')}</legend><div class="chips buddies">${BUDDIES.map(b => `<label class="chip chip--buddy"><input type="radio" name="buddy" value="${b}"${o.buddy === b ? ' checked' : ''}><span>${lipi('happy', { colour: b })}<i class="visually-hidden">${T('buddy.' + b)}</i></span></label>`).join('')}</div></fieldset>`;
  if (step === 'age') return `<h1 id="h">${esc(T('ob.age.title', { name: o.name }))}</h1><p class="lede">${T('ob.age.lede')}</p>
<fieldset><legend>${T('setup.age')}</legend><div class="choices">${AGE_BANDS.map(a => `<label class="choice"><input type="radio" name="age" value="${a}"${o.age === a ? ' checked' : ''}><span><b>${T('setup.years', { a: rng(a.replace('-', '–')) })}</b><small>${T('age.plan.' + a)}</small><small class="pace">${T('age.pace', { n: planFor(a).newPerDay })}</small></span></label>`).join('')}</div></fieldset>`;
  return `<h1 id="h">${esc(T('ob.world.title', { name: o.name }))}</h1><p class="lede">${T('ob.world.lede')}</p>
<fieldset><legend>${T('setup.lang')}</legend><div class="worlds">${CODES.map(c => { const l = app.LANGS[c]; return `<label class="chip world-card world-${c}"><input type="radio" name="lang" value="${c}"${o.language === c ? ' checked' : ''}><span>${scene(c)}<span class="world-label"><b lang="${c}" dir="${l.direction}" style="font-family:${fontOf(l)}">${esc(l.nativeName)}</b><small>${worldName(c)}</small></span></span></label>`; }).join('')}</div></fieldset>`;
}

function render() {
  const o = app.ui.ob, steps = stepsFor(o.adding), step = steps[o.step], last = o.step === steps.length - 1, first = !app.S.profiles.length;
  const back = o.step ? `<button class="btn btn--quiet" type="button" data-act="ob-back">${ic('back')}${T('act.back')}</button>` : o.adding && !first ? `<button class="btn btn--quiet" type="button" data-go="parent">${T('act.cancel')}</button>` : '';
  page(`<section class="onboard" data-step="${step}" aria-labelledby="h">
<div class="dots" role="img" aria-label="${esc(T('ob.step', { n: o.step + 1, total: steps.length }))}">${steps.map((_, i) => `<i class="${i === o.step ? 'now' : i < o.step ? 'past' : ''}"></i>`).join('')}</div>
<form id="setup" class="stack" novalidate>${body(step, o)}
<p class="error" id="err" role="alert"></p>
<div class="row ob-actions">${back}<button class="btn btn--accent btn--grow" type="submit">${last ? T('welcome.start') : T(step === 'hello' ? 'ob.begin' : 'ob.next')}${ic('next')}</button></div>
${step === 'promise' || step === 'name' ? `<p class="caption">${T('setup.privacy')}</p>` : ''}</form></section>`, { nav: false });
  if (step === 'name') $('#nm').focus({ preventScroll: true });
}
const fail = r => { $('#err').textContent = r.code ? T(r.code, r.vars || {}) : r.error; $('#nm')?.focus(); };

export const submits = {
  setup() {
    const o = app.ui.ob, steps = stepsFor(o.adding), step = steps[o.step];
    if (step === 'name') {
      o.name = $('#nm').value;
      const n = cleanName(o.name);
      if (!n.ok) return fail(n);
      if (app.S.profiles.some(p => p.name.toLowerCase() === n.value.toLowerCase())) return fail({ code: 'err.dupe' });
      if (app.S.profiles.length >= 8) return fail({ code: 'err.max', vars: { n: 8 } });
      o.name = n.value;
    }
    sound('tap');
    if (o.step < steps.length - 1) { o.step++; return render(); }
    const r = createProfile(app.S, o);
    if (!r.ok) return fail(r);
    app.ui.lang = r.profile.language; app.ui.pc = null; app.ui.ob = null; persist(); go('home');
  },
};
export const actions = { 'ob-back'() { const o = app.ui.ob; if ($('#nm')) o.name = $('#nm').value; o.step = Math.max(0, o.step - 1); render(); } };
export const changes = {
  buddy(t) { app.ui.ob.buddy = t.value; const a = view.querySelector('.ob-small'); if (a) a.setAttribute('class', `lipi lipi-happy buddy-${t.value} ob-small`); },
  age(t) { if (app.ui.ob) app.ui.ob.age = t.value; },
  lang(t) { if (app.ui.ob) app.ui.ob.language = t.value; },
};
