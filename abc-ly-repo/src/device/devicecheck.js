// On-device self-check: turns facts read from the running WebView into a list of PASS / WARN / FAIL / INFO lines a person can read or send to the developer.
// Nothing here is stored or sent anywhere. The facts are collected by web/js/devicecheck.js; this file only judges them, so it can be tested without a device.
export function evaluateEnv(f) {
  const out = [], add = (id, status, text) => out.push({ id, status, text });
  add('touch', f.maxTouchPoints > 0 ? 'pass' : 'warn', f.maxTouchPoints > 0 ? `Touch input is available (${f.maxTouchPoints} touch points).` : 'No touch points reported. Expected on a phone or tablet; normal on a desktop browser.');
  const bad = [f.htmlOverflowY, f.bodyOverflowY].filter(v => v === 'hidden' || v === 'clip');
  add('overflow', bad.length ? 'fail' : 'pass', bad.length ? 'The page or its body has overflow hidden, which stops scrolling.' : 'Neither the page nor its body blocks vertical scrolling.');
  add('scroller', f.hasScrollingElement ? 'pass' : 'fail', f.hasScrollingElement ? 'The document is the scroller (no nested full-height scroll container to trap swipes).' : 'No document scrolling element was found.');
  const cover = /viewport-fit=cover/.test(f.viewportMeta ?? '');
  add('viewport', cover ? 'pass' : 'warn', cover ? 'The viewport uses the full screen (viewport-fit=cover); safe-area padding is needed.' : 'viewport-fit=cover is missing, so safe-area insets will read as 0.');
  const bottom = Number(f.safeBottom) || 0, top = Number(f.safeTop) || 0;
  add('safearea', 'info', `Safe-area insets: top ${top}px, bottom ${bottom}px. (A notched iPhone in portrait normally shows a top inset of about 47px or more and a bottom inset near 34px. Zero on a desktop is normal.)`);
  add('native', 'info', f.native ? `Running inside the native app (${f.platform || 'unknown platform'}).` : 'Running in a normal browser, not the native app.');
  add('storage', f.persisted ? 'pass' : 'warn', f.persisted ? 'Progress is saved on this device and survives restarts.' : 'Progress is not being saved durably; it will be lost when the app closes.');
  add('voices', f.voices > 0 ? 'info' : 'warn', f.voices > 0 ? `${f.voices} device voices were found.` : 'No device voices were found. Spoken letter names and words will say that audio is unavailable.');
  const px = Number(f.rootFontPx) || 0;
  add('textsize', px >= 14 ? 'info' : 'warn', `Root text size is ${px}px (16px is the usual default; larger means a bigger system text size is being applied).`);
  add('motion', 'info', f.reducedMotion ? 'Reduce Motion is on; animations are minimised.' : 'Reduce Motion is off.');
  if (f.ua) add('ua', 'info', `Reported by the web view: ${f.ua}`);
  return out;
}
// The things a script cannot judge on its own need a finger: swiping inside a box, swiping the page, tapping.
export function interactiveVerdicts({ boxMoved, pageMoved, taps }) {
  return [
    { id: 'box', status: boxMoved ? 'pass' : 'pending', text: boxMoved ? 'Swiping inside the box scrolled it.' : 'Swipe up inside the box to test inner scrolling.' },
    { id: 'page', status: pageMoved ? 'pass' : 'pending', text: pageMoved ? 'Swiping the page scrolled it.' : 'Now swipe the page itself (outside the box) to test page scrolling.' },
    { id: 'tap', status: taps >= 3 ? 'pass' : 'pending', text: taps >= 3 ? `The test button registered ${taps} taps.` : `Tap the test button 3 times (${taps} so far).` },
  ];
}
export const summary = rows => rows.map(r => `[${r.status.toUpperCase()}] ${r.text}`).join('\n');
export const overall = rows => rows.some(r => r.status === 'fail') ? 'fail' : rows.some(r => r.status === 'pending') ? 'pending' : rows.some(r => r.status === 'warn') ? 'warn' : 'pass';
