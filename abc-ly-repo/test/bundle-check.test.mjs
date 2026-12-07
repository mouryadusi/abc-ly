import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { checkBundle } from '../scripts/bundle-check.mjs'; import { build } from '../scripts/build.mjs';
const fresh = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-bc-')); build(d); return d; };
const failed = d => checkBundle(d).filter(x => !x.pass).map(x => x.name);
test('the real build passes every start-up file check', () => { const d = fresh(); assert.deepEqual(failed(d), []); fs.rmSync(d, { recursive: true }); });
test('the root page redirects to a FILE: the old "web/" redirect is rejected (Capacitor answers extensionless paths with the root index.html, which loops)', () => {
  const d = fresh(), root = fs.readFileSync(path.join(d, 'index.html'), 'utf8'); assert.match(root, /url=web\/index\.html/);
  fs.writeFileSync(path.join(d, 'index.html'), root.replaceAll('web/index.html', 'web/')); assert.ok(failed(d).some(n => /redirects to "web\/"/.test(n)), failed(d).join('|')); fs.rmSync(d, { recursive: true });
});
test('a missing module, a syntax error, a missing export and an extensionless import are each caught', () => {
  let d = fresh(); fs.rmSync(path.join(d, 'web/js/core.js')); assert.ok(failed(d).some(n => /core\.js.*exists/.test(n))); fs.rmSync(d, { recursive: true });
  d = fresh(); fs.appendFileSync(path.join(d, 'web/js/fx.js'), '\nconst = ;\n'); assert.ok(failed(d).some(n => /fx\.js parses/.test(n))); fs.rmSync(d, { recursive: true });
  d = fresh(); let f = path.join(d, 'web/js/app.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("import { record } from", "import { record, notThere } from")); assert.ok(failed(d).some(n => /exports "notThere"/.test(n))); fs.rmSync(d, { recursive: true });
  d = fresh(); f = path.join(d, 'web/js/app.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("'./core.js'", "'./core'")); assert.ok(failed(d).some(n => /has a file extension/.test(n))); fs.rmSync(d, { recursive: true });
});
test('the start-up guard ships in the build and is loaded by the page before the app', () => {
  const d = fresh(), html = fs.readFileSync(path.join(d, 'web/index.html'), 'utf8'); assert.ok(fs.existsSync(path.join(d, 'web/boot-guard.js')));
  assert.ok(html.indexOf('boot-guard.js') > 0 && html.indexOf('boot-guard.js') < html.indexOf('js/app.js')); fs.rmSync(d, { recursive: true });
});
