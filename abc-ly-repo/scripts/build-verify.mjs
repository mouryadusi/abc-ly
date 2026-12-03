// Proves the release build is reproducible: builds twice into separate folders and requires identical files,
// then checks an existing dist/ (if present) still matches its own manifest (nothing edited after the build).
//   npm run build:verify
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { build, manifest } from './build.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function verify() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-repro-')), a = path.join(tmp, 'a'), b = path.join(tmp, 'b');
  try {
    const ra = build(a), rb = build(b), ma = fs.readFileSync(path.join(a, 'BUILD-MANIFEST.json'), 'utf8'), mb = fs.readFileSync(path.join(b, 'BUILD-MANIFEST.json'), 'utf8');
    const problems = [];
    if (ma !== mb) problems.push('two builds of the same source produced different manifests');
    if (ra.version !== rb.version) problems.push('versions differ');
    return { ok: !problems.length, problems, version: ra.version, files: ra.files, bytes: ra.bytes, sha256: crypto.createHash('sha256').update(ma).digest('hex') };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
export function checkDist(dir = path.join(ROOT, 'dist')) {
  const mf = path.join(dir, 'BUILD-MANIFEST.json'); if (!fs.existsSync(mf)) return { present: false, problems: [] };
  const saved = JSON.parse(fs.readFileSync(mf, 'utf8')), now = manifest(dir, saved.version);
  const problems = JSON.stringify(saved) === JSON.stringify(now) ? [] : ['dist/ no longer matches its manifest: files were added, removed or changed after the build'];
  return { present: true, problems };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = verify(), d = checkDist(); const bad = [...r.problems, ...d.problems];
  console.log(bad.length ? 'NOT reproducible: ' + bad.join('; ') : `reproducible: 2 builds identical, ${r.files} files, ${r.bytes} bytes, version ${r.version}, manifest sha256 ${r.sha256.slice(0, 16)}${d.present ? ', dist/ matches its manifest' : ''}`);
  process.exit(bad.length ? 1 : 0);
}
