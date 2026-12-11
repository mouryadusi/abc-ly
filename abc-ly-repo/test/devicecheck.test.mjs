import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateEnv, interactiveVerdicts, summary, overall } from '../src/device/devicecheck.js';
const good = { maxTouchPoints: 5, htmlOverflowY: 'visible', bodyOverflowY: 'visible', hasScrollingElement: true, viewportMeta: 'width=device-width, viewport-fit=cover', safeTop: 47, safeBottom: 34, native: true, platform: 'ios', persisted: true, voices: 12, rootFontPx: 17, reducedMotion: false, ua: 'x' };
const status = (f, id) => evaluateEnv(f).find(r => r.id === id).status;
test('a healthy iPhone profile has no failures or warnings', () => { assert.equal(overall(evaluateEnv(good)), 'pass'); });
test('fault injection: each broken fact is reported on its own line', () => {
  assert.equal(status({ ...good, htmlOverflowY: 'hidden' }, 'overflow'), 'fail');
  assert.equal(status({ ...good, bodyOverflowY: 'clip' }, 'overflow'), 'fail');
  assert.equal(status({ ...good, hasScrollingElement: false }, 'scroller'), 'fail');
  assert.equal(status({ ...good, viewportMeta: 'width=device-width' }, 'viewport'), 'warn');
  assert.equal(status({ ...good, persisted: false }, 'storage'), 'warn');
  assert.equal(status({ ...good, voices: 0 }, 'voices'), 'warn');
  assert.equal(status({ ...good, maxTouchPoints: 0 }, 'touch'), 'warn');
  assert.equal(overall(evaluateEnv({ ...good, htmlOverflowY: 'hidden' })), 'fail');
});
test('the interactive checks stay pending until the person has actually swiped and tapped', () => {
  assert.equal(overall(interactiveVerdicts({ boxMoved: false, pageMoved: false, taps: 0 })), 'pending');
  assert.equal(overall(interactiveVerdicts({ boxMoved: true, pageMoved: true, taps: 2 })), 'pending');
  assert.equal(overall(interactiveVerdicts({ boxMoved: true, pageMoved: true, taps: 3 })), 'pass');
});
test('the summary is plain text with one tagged line per check', () => {
  const s = summary(evaluateEnv(good)); assert.match(s, /^\[PASS\] /); assert.equal(s.split('\n').length, evaluateEnv(good).length);
});
