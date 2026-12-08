import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Source-level guard only. Whether WKWebView really scales with the iOS text-size setting must be checked on a device (docs/RELEASE_GATES.md, gate C/G).
const css = readFileSync(new URL('../web/css/app.css', import.meta.url), 'utf8');
test('the Dynamic Type rule exists, is feature-gated, and keeps the app font family', () => {
  assert.match(css, /@supports \(font:-apple-system-body\)\{html\{font:-apple-system-body;font-family:var\(--font-ui\)\}\}/);
});
test('every layout size stays relative so Dynamic Type can scale it (no px root font size)', () => {
  const all = readFileSync(new URL('../web/css/components.css', import.meta.url), 'utf8') + css;
  assert.doesNotMatch(all, /html\s*\{[^}]*font-size:\s*\d+px/);
});
