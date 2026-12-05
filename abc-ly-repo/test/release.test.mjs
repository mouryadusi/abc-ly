import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { release, scanSecrets, dependencyProblems, zipDeterministic, missingEnv } from '../scripts/release.mjs';
test('the secret scan finds credentials and leaves the real build clean', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-sec-'));
  for (const [n, t] of [['a.js', 'const k = "service_role"'], ['b.js', 'x = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnopqrstuv"'], ['c.js', 'password = "hunter2hunter2"'], ['d.txt', '-----BEGIN RSA PRIVATE KEY-----']]) fs.writeFileSync(path.join(d, n), t);
  assert.equal(scanSecrets(d).length, 4); fs.rmSync(d, { recursive: true });
});
test('dependency rules: none today; if added they must be exact and locked', () => {
  assert.deepEqual(dependencyProblems(), []);
  const bad = dependencyProblems({ devDependencies: { x: '^1.0.0' } }); assert.ok(bad.some(p => /lock/.test(p)) || bad.some(p => /pinned/.test(p)));
  assert.deepEqual(missingEnv({}), []);
});
test('the release ZIP is deterministic and the manifest records its hash, reproducibility and a clean scan', () => {
  const o1 = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-r1-')), o2 = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-r2-'));
  process.env.ALLOW_DIRTY_RELEASE = '1';   // this test builds from whatever is checked out; the dirty-tree refusal is a release-time rule
  const a = release(o1), b = release(o2); assert.ok(a.ok, a.problems?.join()); assert.ok(b.ok);
  assert.equal(a.manifest.artifact.sha256, b.manifest.artifact.sha256, 'same source, same ZIP bytes');
  const m = JSON.parse(fs.readFileSync(path.join(o1, 'RELEASE-MANIFEST.json'), 'utf8'));
  assert.equal(m.secretScan, 'clean'); assert.equal(m.dependencies, 'none'); assert.match(m.notAProof, /not been signed/); assert.match(m.artifact.name, /^abc-ly-web-[0-9a-f]{12}\.zip$/);
  assert.ok(fs.statSync(path.join(o1, m.artifact.name)).size > 100_000);
  for (const d of [o1, o2]) fs.rmSync(d, { recursive: true });
});
