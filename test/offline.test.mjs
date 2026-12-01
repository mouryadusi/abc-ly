import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ROOT, listFiles, render } from '../scripts/precache.mjs';
import { build } from '../scripts/build.mjs';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('the offline file list is current (run `npm run precache` if this fails)', () => assert.equal(read('web/precache.js'), render('dev', listFiles())));
test('everything index.html and the manifest refer to is saved for offline use', () => {
  const files = new Set(listFiles()), manifest = JSON.parse(read('web/manifest.webmanifest'));
  const refs = [...read('web/index.html').matchAll(/(?:href|src)="([^"#]+)"/g)].map(m => m[1]);
  for (const r of [...refs, ...manifest.icons.map(i => i.src)]) assert.ok(files.has(r), r);
  for (const m of read('web/css/fonts.css').matchAll(/url\(\.\.\/([^)]+)\)/g)) assert.ok(files.has(m[1]), m[1]);
});
test('every module the app imports is saved for offline use', () => {
  const files = new Set(listFiles());
  for (const f of files) {
    if (!f.endsWith('.js')) continue;
    const from = path.posix.join('web', f);
    for (const m of read(from).matchAll(/^\s*(?:import|export)\s[^'"\n]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) {
      const target = path.posix.relative('web', path.posix.join(path.posix.dirname(from), m[1] || m[2]));
      assert.ok(files.has(target), `${f} imports ${target}`);
    }
  }
});
test('a build holds the app only, with a versioned offline list', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-build-'));
  try {
    const r = build(dir);
    assert.match(r.version, /^[0-9a-f]{12}$/);
    assert.ok(fs.readFileSync(path.join(dir, 'web/precache.js'), 'utf8').includes(r.version));
    for (const f of listFiles()) assert.ok(fs.existsSync(path.join(dir, 'web', f)), f);
    for (const f of ['web/prototype.html', 'web/stroke-author.html', 'web/design-system.html', 'test', 'supabase', 'docs']) assert.ok(!fs.existsSync(path.join(dir, f)), f);
    assert.equal(build(dir).version, r.version, 'rebuilding the same sources gives the same version');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('the build refuses to overwrite a folder it did not make', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-keep-'));
  try { fs.writeFileSync(path.join(dir, 'notes.txt'), 'x'); assert.throws(() => build(dir), /not an earlier build/); assert.ok(fs.existsSync(path.join(dir, 'notes.txt'))); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
