import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
const S = 'scripts/mac/ios-build.sh', text = fs.readFileSync(S, 'utf8');
test('the Mac script is valid bash and says plainly that it has not been run', () => {
  assert.equal(spawnSync('bash', ['-n', S]).status, 0); assert.match(text, /NOTHING IN THIS SCRIPT HAS BEEN RUN/);
});
test('the Mac script stops on a machine that is not a Mac, and does not upload or hold credentials', () => {
  if (process.platform !== 'darwin') { const r = spawnSync('bash', [S, 'prepare'], { encoding: 'utf8' }); assert.equal(r.status, 1); assert.match(r.stderr, /needs macOS/); }
  assert.doesNotMatch(text, /altool|--upload|APP_STORE_CONNECT_API|password|TEAM_ID=[A-Z0-9]{10}/, 'it must not upload or embed credentials');
  assert.match(text, /\[ -n "\$\{TEAM_ID:-\}" \]/, 'archiving requires the caller to supply a team');
});
test('the Mac package names every step that needs a Mac, an Apple account or a device', () => {
  const d = fs.readFileSync('docs/MAC_XCODE_EXECUTION_PACKAGE.md', 'utf8'); for (const w of ['macOS', 'Xcode 26', 'Apple Developer', 'physical iPhone', 'iPad']) assert.ok(d.includes(w), w);
  assert.match(d, /NOT BUILT/);
});
