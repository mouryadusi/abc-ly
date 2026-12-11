// The grown-ups' Device check: reads facts from the running web view, asks for three small gestures, and shows a plain-text report.
// Everything stays in memory and on screen; nothing is stored, logged or sent.
import { app, T, esc } from './core.js';
import { evaluateEnv, interactiveVerdicts, summary, overall } from '../../src/device/devicecheck.js';

function probe(prop) { const d = document.createElement('div'); d.style.cssText = `position:fixed;visibility:hidden;${prop}:env(safe-area-inset-${prop.replace('padding-', '')})`; document.body.append(d); const v = parseFloat(getComputedStyle(d)[prop]) || 0; d.remove(); return v; }
export function collectFacts() {
  const h = document.documentElement, b = document.body, cap = window.Capacitor;
  return {
    maxTouchPoints: navigator.maxTouchPoints || 0, htmlOverflowY: getComputedStyle(h).overflowY, bodyOverflowY: getComputedStyle(b).overflowY, hasScrollingElement: !!document.scrollingElement,
    viewportMeta: document.querySelector('meta[name=viewport]')?.content ?? '', safeTop: probe('padding-top'), safeBottom: probe('padding-bottom'),
    native: !!(cap || location.protocol === 'capacitor:'), platform: cap?.getPlatform?.() ?? '', persisted: !!app.persisted,
    voices: globalThis.speechSynthesis?.getVoices?.().length ?? 0, rootFontPx: parseFloat(getComputedStyle(h).fontSize) || 0,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, ua: navigator.userAgent.replace(/\s+/g, ' ').slice(0, 160),
  };
}
const st = () => app.ui.dc;
export function dcSection(section) {
  const d = st();
  if (!d) return section('device', 'check', T('dc.title'), `<p>${T('dc.intro')}</p><button class="btn btn--accent" data-act="dcrun">${T('dc.run')}</button>`);
  const rows = [...evaluateEnv(d.facts), ...interactiveVerdicts(d)];
  const o = overall(rows);
  return section('device', 'check', T('dc.title'), `<p>${T('dc.intro')}</p>
<div class="dc-box" tabindex="0" role="region" aria-label="${T('dc.box')}"><p>${T('dc.box')}</p><div class="dc-tall" aria-hidden="true"></div></div>
<p><button class="btn" data-act="dctap">${T('dc.tap')}</button> <span class="caption" role="status" aria-live="polite">${T('dc.taps', { n: d.taps })}</span></p>
<ul class="dc-list">${rows.map(r => `<li class="dc-${r.status}"><b>${r.status.toUpperCase()}</b> ${esc(r.text)}</li>`).join('')}</ul>
<p class="caption" role="status" aria-live="polite">${esc(o.toUpperCase())}</p>
<button class="btn btn--quiet" data-act="dcreport">${T('dc.copy')}</button>${d.report ? `<pre class="dc-report" data-selectable>${esc(summary(rows))}</pre>` : ''}`);
}
export const dcActions = {
  dcrun(_b, _e, rerender) { app.ui.dc = { facts: collectFacts(), boxMoved: false, pageMoved: false, taps: 0, report: false, y0: scrollY }; rerender(); },
  dctap(_b, _e, rerender) { if (st()) { st().taps++; rerender(); } },
  dcreport(_b, _e, rerender) { if (st()) { st().report = true; rerender(); } },
};
// Scroll events do not bubble, so they are caught on the way down. A change is only counted once the check has started.
export function dcWatch(rerender) {
  addEventListener('scroll', e => {
    const d = st(); if (!d) return;
    if (e.target?.classList?.contains('dc-box')) { if (!d.boxMoved && e.target.scrollTop > 8) { d.boxMoved = true; d.y0 = scrollY; rerender(); } }
    else if (d.boxMoved && !d.pageMoved && Math.abs(scrollY - d.y0) > 60) { d.pageMoved = true; rerender(); }
  }, { capture: true, passive: true });
}
