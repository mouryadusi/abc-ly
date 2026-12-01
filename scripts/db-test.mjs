// Applies the migrations to a throw-away local Postgres and runs the isolation and privilege tests.
//   npm run db:test
// Needs the Postgres server programs (initdb, pg_ctl, psql); set PG_BIN if they are not found.
// This proves the SQL behaves in plain Postgres with a stand-in for Supabase's auth. It does NOT prove anything
// about a real Supabase project: run supabase/tests/rls_isolation.sql there as well.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';
import { ROOT } from './precache.mjs';
const findBin = () => {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const base = '/usr/lib/postgresql';
  const v = fs.existsSync(base) ? fs.readdirSync(base).sort((a, b) => b - a).find(d => fs.existsSync(`${base}/${d}/bin/initdb`)) : null;
  return v ? `${base}/${v}/bin` : '';
};
const bin = findBin(), exe = n => (bin ? path.join(bin, n) : n);
const root = process.getuid?.() === 0; // Postgres refuses to run as root
const run = (cmd, args, opts = {}) => execFileSync(root ? 'runuser' : cmd, root ? ['-u', 'postgres', '--', cmd, ...args] : args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts });
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-db-'));
if (root) execFileSync('chown', ['postgres', dir]);
const data = path.join(dir, 'data'), port = String(await freePort());
let started = false, failures = 0;
try {
  run(exe('initdb'), ['-D', data, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-sync'], { cwd: dir });
  run(exe('pg_ctl'), ['-D', data, '-o', `-p ${port} -k ${dir} -c listen_addresses=`, '-l', path.join(dir, 'log'), '-w', 'start'], { cwd: dir, stdio: 'ignore' });
  started = true;
  const sql = (file, extra = []) => run(exe('psql'), ['-h', dir, '-p', port, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-v', 'ON_ERROR_STOP=1', ...extra, '-f', '-'], { input: fs.readFileSync(file, 'utf8'), cwd: dir });
  const at = p => path.join(ROOT, 'supabase', p);
  console.log(`Postgres ${run(exe('postgres'), ['--version'], { cwd: dir }).trim().replace(/^postgres \(PostgreSQL\) /, '')}`);
  sql(at('tests/local_auth_shim.sql'));
  for (const f of fs.readdirSync(at('migrations')).filter(f => f.endsWith('.sql')).sort()) { sql(at(`migrations/${f}`)); console.log(`applied ${f}`); }
  for (const [file, expected] of [['rls_isolation.sql', 22], ['privileges.sql', 11]]) {
    const rows = sql(at(`tests/${file}`), ['-A', '-t', '-F', '\t']).split('\n').map(l => l.split('\t')).filter(c => /^\d+$/.test(c[0]) && /^[tf]$/.test(c[2] ?? ''));
    console.log(`\n${file}`);
    for (const [n, name, ok, detail] of rows) console.log(`${ok === 't' ? 'PASS' : 'FAIL'} ${n}. ${name}${ok === 't' ? '' : `  [${detail ?? ''}]`}`);
    const bad = rows.filter(r => r[2] !== 't').length;
    if (rows.length !== expected) { console.log(`FAIL expected ${expected} checks, got ${rows.length}`); failures++; }
    failures += bad;
  }
  console.log(failures ? `\n${failures} database check(s) failed` : '\nall database checks passed (local Postgres, not Supabase)');
} catch (e) {
  failures++;
  console.error(String(e.stderr || e.message).trim());
  if (e.code === 'ENOENT') console.error('Postgres server programs not found. Install Postgres or set PG_BIN.');
} finally {
  if (started) try { run(exe('pg_ctl'), ['-D', data, '-m', 'immediate', '-w', 'stop'], { cwd: dir, stdio: 'ignore' }); } catch { /* already stopped */ }
  fs.rmSync(dir, { recursive: true, force: true });
}
process.exit(failures ? 1 : 0);
