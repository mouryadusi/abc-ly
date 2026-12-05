// The door to the grown-ups area (a PIN if one is set, otherwise a sum) and the daily-limit break screen.
import { app, $, esc, ic, T, page, persist, go, activeProfile, today } from '../core.js';
import { hasPin, checkPin, startRecovery, finishRecovery, cancelRecovery, pinSupported, timeUp } from '../../../src/controls/controls.js';
import { lipi } from '../art/mascot.js';

const num = (lo, span) => lo + Math.floor(Math.random() * span);
export function vGate() {
  // Forgot PIN: first visit starts a ten-minute wait; only after it is a question offered.
  if (app.ui.forgot && hasPin(app.S) && startRecovery(app.S) === 'waiting') {
    persist();
    return page(`<section class="hero gate"><span class="gate-lock">${ic('lock')}</span><h1>${T('gate.title')}</h1><p class="lede">${T('gate.recoverWait')}</p>
<div class="row"><button class="btn btn--quiet" type="button" data-act="recoverCancel">${T('act.back')}</button></div></section>`, { tab: 'parent' });
  }
  const pin = hasPin(app.S) && pinSupported() && !app.ui.forgot;
  let label, lead;
  if (pin) { label = T('gate.pin'); lead = T('gate.pinLead'); }
  else if (app.ui.forgot) { const a = num(13, 7), b = num(12, 8); app.ui.gateAns = a * b; label = `<bdi dir="ltr">${a} × ${b} = ?</bdi>`; lead = T('gate.forgotLead'); }
  else { const a = num(11, 8), b = num(13, 8); app.ui.gateAns = a + b; label = `<bdi dir="ltr">${a} + ${b} = ?</bdi>`; lead = T('gate.lead'); }
  page(`<section class="hero gate"><span class="gate-lock">${ic('lock')}</span><h1>${T('gate.title')}</h1><p class="lede">${lead}</p>
<form id="gateForm" class="stack" novalidate><div class="field"><label for="ga"><b>${label}</b></label><input id="ga" type="${pin ? 'password' : 'text'}" inputmode="numeric" autocomplete="off" maxlength="6" aria-describedby="gerr"></div><p class="error" id="gerr" role="alert"></p>
<div class="row"><button class="btn" type="submit">${T('gate.open')}</button><button class="btn btn--quiet" type="button" data-go="home">${T('act.back')}</button></div>
${pin ? `<button class="link" type="button" data-act="forgot">${T('gate.forgot')}</button>` : ''}</form></section>`, { tab: 'parent' });
}
export function vBreak() {
  const p = activeProfile(app.S);
  if (!timeUp(app.S, p.id, today())) return go('home');
  page(`<section class="hero break" aria-labelledby="bh">${lipi('sleep', { colour: p.buddy, cls: 'break-lipi' })}<h1 id="bh">${T('break.title')}</h1><p class="lede">${esc(T('break.body', { name: p.name }))}</p>
<div class="row"><button class="btn btn--quiet" data-go="parent">${ic('lock')}${T('nav.parent')}</button></div>
${app.S.profiles.length > 1 ? `<div class="chips" role="group" aria-label="${T('a11y.who')}">${app.S.profiles.map(q => `<label class="chip"><input type="radio" name="who" value="${q.id}"${q.id === p.id ? ' checked' : ''}><span>${esc(q.name)}</span></label>`).join('')}</div>` : ''}</section>`, { nav: false, kind: 'child' });
}
export const actions = { forgot() { app.ui.forgot = true; vGate(); }, recoverCancel() { cancelRecovery(app.S); persist(); app.ui.forgot = false; vGate(); } };
const unlock = () => { app.ui.gate = true; app.ui.forgot = false; go('parent'); };
export const submits = {
  async gateForm() {
    const value = $('#ga').value.trim(), fail = key => { vGate(); const e = $('#gerr'); if (e) e.textContent = T(key); };
    if (hasPin(app.S) && pinSupported() && !app.ui.forgot) {
      const r = await checkPin(app.S, value); persist();
      if (location.hash !== '#gate') return; // left while the PIN was being checked
      if (r === 'ok') return unlock();
      return fail(r === 'locked' ? 'gate.locked' : 'gate.pinWrong');
    }
    if (value === String(app.ui.gateAns)) {
      if (app.ui.forgot) { if (!finishRecovery(app.S)) { app.ui.forgot = false; return vGate(); } persist(); }
      return unlock();
    }
    fail('gate.wrong');
  },
};
