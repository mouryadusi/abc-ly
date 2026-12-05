// Release automation: gates -> build -> reproducibility -> secret scan -> deterministic ZIP -> release manifest.
//   npm run release            writes release/abc-ly-web-<version>.zip and release/RELEASE-MANIFEST.json
// Nothing here signs, uploads or publishes anything. It needs no environment variables; if the app ever needs one, add it to REQUIRED_ENV.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { build } from './build.mjs'; import { verify } from './build-verify.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REQUIRED_ENV = [];   // none: the web app is static and makes no network calls
const SECRETS = [[/service_role/i, 'a Supabase service-role reference'], [/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./, 'a JSON Web Token'], [/sk_(live|test)_[A-Za-z0-9]{10,}/, 'a payment secret key'], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'], [/AKIA[0-9A-Z]{16}/, 'an AWS access key'], [/(api[_-]?key|secret|password)\s*[:=]\s*['"][^'"]{8,}['"]/i, 'a hard-coded credential']];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
export function scanSecrets(dir) {
  const hits = [];
  for (const f of walk(dir)) { if (/\.(woff2|png|ico)$/.test(f)) continue; const t = fs.readFileSync(f, 'utf8'); for (const [re, what] of SECRETS) if (re.test(t)) hits.push(`${path.relative(dir, f)}: ${what}`); }
  return hits;
}
export function dependencyProblems(pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies }, e = [];
  if (Object.keys(deps).length && !fs.existsSync(path.join(ROOT, 'package-lock.json'))) e.push('dependencies are declared but there is no package-lock.json');
  for (const [n, v] of Object.entries(deps)) if (!/^\d/.test(v)) e.push(`${n}@${v} is not pinned to an exact version`);
  return e;
}
export const missingEnv = (env = process.env) => REQUIRED_ENV.filter(k => !env[k]);
// A ZIP whose bytes depend only on its contents: sorted names, fixed timestamps, no extra attributes.
export function zipDeterministic(dir, out) {
  execFileSync('python3', ['-I', '-c', `
import sys, zipfile, os
src, out = sys.argv[1], sys.argv[2]
names = sorted(os.path.relpath(os.path.join(r, f), src).replace(os.sep, '/') for r, _, fs in os.walk(src) for f in fs)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for n in names:
        i = zipfile.ZipInfo(n, date_time=(2020, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16
        z.writestr(i, open(os.path.join(src, n), 'rb').read())
`, dir, out]);
}
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
export function release(outDir = path.join(ROOT, 'release')) {
  const problems = [...missingEnv().map(k => `missing environment variable ${k}`), ...dependencyProblems()];
  const rep = verify(); problems.push(...rep.problems);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-rel-')), dist = path.join(tmp, 'dist'); const b = build(dist);
  problems.push(...scanSecrets(dist).map(h => 'secret scan: ' + h));
  let dirtyNow = null; try { dirtyNow = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT }).toString().trim().length > 0; } catch { /* not a git checkout */ }
  if (dirtyNow && !process.env.ALLOW_DIRTY_RELEASE) problems.push('the working tree has uncommitted changes, so the manifest could not name the exact source; commit first (or set ALLOW_DIRTY_RELEASE=1 for a throwaway build)');
  if (problems.length) { fs.rmSync(tmp, { recursive: true, force: true }); return { ok: false, problems }; }
  fs.mkdirSync(outDir, { recursive: true });
  const zip = path.join(outDir, `abc-ly-web-${b.version}.zip`); zipDeterministic(dist, zip);
  let commit = null, dirty = null; try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim(); dirty = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT }).toString().trim().length > 0; } catch { /* not a git checkout */ }
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const manifest = { app: 'ABC LY', packageVersion: pkg.version, buildVersion: b.version, files: b.files, bytes: b.bytes, buildManifestSha256: sha(path.join(dist, 'BUILD-MANIFEST.json')),
    artifact: { name: path.basename(zip), sha256: sha(zip), bytes: fs.statSync(zip).size }, reproducible: true, secretScan: 'clean', dependencies: 'none', sourceCommit: commit, workingTreeDirty: dirty,
    notAProof: 'This is a web build. It has not been signed, notarised, uploaded or tested on a device. Native iOS/Android builds are separate and not produced here.' };
  fs.writeFileSync(path.join(outDir, 'RELEASE-MANIFEST.json'), JSON.stringify(manifest, null, 1) + '\n');
  fs.rmSync(tmp, { recursive: true, force: true }); return { ok: true, manifest, zip };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = release(); if (!r.ok) { console.error('release refused:\n- ' + r.problems.join('\n- ')); process.exit(1); }
  console.log(`release built: ${r.manifest.artifact.name} sha256 ${r.manifest.artifact.sha256.slice(0, 16)}... (${r.manifest.files} files, reproducible, secret scan clean)`);
}
