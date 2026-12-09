// Proves a source ZIP is complete: extract it into a fresh empty directory, check it has no secrets or build output, then run the
// unit tests and the production build from there. Usage: node scripts/verify-source-zip.mjs path/to/abc-ly-source.zip
// Needs `unzip` and Node. The project has no runtime or dev dependencies, so no install step is needed.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const zip = resolve(process.argv[2] || '');
if (!existsSync(zip)) { console.error('usage: node scripts/verify-source-zip.mjs <zip>'); process.exit(2); }
const dir = mkdtempSync(join(tmpdir(), 'abcly-zip-'));
execFileSync('unzip', ['-q', zip, '-d', dir]);
const roots = readdirSync(dir); const root = roots.length === 1 && statSync(join(dir, roots[0])).isDirectory() ? join(dir, roots[0]) : dir;
const bad = [];
const walk = (d, rel = '') => { for (const n of readdirSync(d)) { const p = join(d, n), r = rel + n; if (statSync(p).isDirectory()) { if (['node_modules', 'dist', '.git'].includes(n)) bad.push(r + '/'); else walk(p, r + '/'); } else if (/\.(pem|p12|key|mobileprovision|env)$/i.test(n) || /^\.env/.test(n)) bad.push(r); } };
walk(root);
for (const need of ['package.json', 'README.md', 'web/index.html', 'src', 'content/en.json', 'test']) if (!existsSync(join(root, need))) bad.push('missing ' + need);
let ok = bad.length === 0; if (!ok) console.log('FAIL layout:', bad);
const run = (label, args) => { try { const out = execFileSync('npm', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }); const m = out.match(/# (tests|pass|fail) \d+/g); console.log('PASS', label, m ? m.join(' ') : out.trim().split('\n').slice(-1)[0].slice(0, 120)); } catch (e) { ok = false; console.log('FAIL', label, String(e.stdout || e.message).split('\n').slice(-8).join('\n')); } };
run('npm test (unit)', ['test']); run('npm run build:verify (twice-built, identical)', ['run', 'build:verify']);
console.log(ok ? `source ZIP verified from a clean directory: ${root}` : 'source ZIP verification FAILED'); process.exit(ok ? 0 : 1);
