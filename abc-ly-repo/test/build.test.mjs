import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { verify, checkDist } from '../scripts/build-verify.mjs'; import { build } from '../scripts/build.mjs';
test('the release build is reproducible: two builds give identical files', () => { const r = verify(); assert.deepEqual(r.problems, []); assert.ok(r.ok); });
test('the manifest lists every file with a hash, has no dates, and detects tampering', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-b-')); try {
    build(d); const m = JSON.parse(fs.readFileSync(path.join(d, 'BUILD-MANIFEST.json'), 'utf8'));
    assert.ok(m.fileCount > 60 && m.files.every(f => /^[0-9a-f]{64}$/.test(f.sha256))); assert.ok(!/20\d\d-\d\d-\d\d|T\d\d:\d\d/.test(JSON.stringify(m)), 'no timestamps');
    assert.ok(m.files.some(f => f.path === 'src/i18n/catalog.js') && m.files.some(f => f.path === 'web/fonts/licenses/OFL.txt' || f.path.startsWith('web/fonts/licenses/')));
    assert.deepEqual(checkDist(d).problems, []);
    fs.appendFileSync(path.join(d, 'web/js/app.js'), '\n//x'); assert.equal(checkDist(d).problems.length, 1);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('the build is not shipping secrets, tests, docs or development servers', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-b-')); try {
    build(d); const m = JSON.parse(fs.readFileSync(path.join(d, 'BUILD-MANIFEST.json'), 'utf8')).files.map(f => f.path);
    for (const p of m) assert.ok(!/^(test|docs|scripts|supabase|node_modules)\/|\.env|\.pem$|author\.html|stroke-author|coverage\.html/.test(p), p);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('payload budget: the offline bundle stays small (under 1.3 MB) and no single file is over 250 KB', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-b-')); try {
    const r = build(d); assert.ok(r.bytes < 1.3 * 1024 * 1024, `bundle is ${r.bytes} bytes`);
    for (const f of JSON.parse(fs.readFileSync(path.join(d, 'BUILD-MANIFEST.json'), 'utf8')).files) assert.ok(f.bytes < 250 * 1024, `${f.path} is ${f.bytes} bytes`);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
