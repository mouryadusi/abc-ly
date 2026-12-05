// Checks a generated Capacitor Android project against what ABC LY requires. File checks only: it cannot tell you the app builds,
// signs or runs (that needs the Android SDK, and a device or emulator).
//   npm run android:check [-- path/to/android]       exit code 1 if anything fails
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { configureManifest, FORBIDDEN } from './android-configure.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function check(dir) {
  const out = [], ok = (name, pass, detail = '') => out.push({ name, pass: !!pass, detail });
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
  const read = f => fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : null;
  const man = read('app/src/main/AndroidManifest.xml'); ok('AndroidManifest.xml exists', !!man);
  const gradle = read('app/build.gradle') ?? read('app/build.gradle.kts') ?? ''; ok('app/build.gradle exists', !!gradle);
  ok('applicationId matches capacitor.config.json', new RegExp(`(applicationId|namespace)\\s*=?\\s*["']${cfg.appId.replace(/\./g, '\\.')}["']`).test(gradle), cfg.appId);
  ok('no placeholder application id', !/com\.getcapacitor\.app|com\.example/.test(gradle));
  ok('versionCode and versionName are set', /versionCode\s*=?\s*\d+/.test(gradle) && /versionName\s*=?\s*["']/.test(gradle));
  if (man) {
    const perms = [...man.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map(m => m[1]);
    ok('declares RECORD_AUDIO (the only permission the app needs)', perms.includes('android.permission.RECORD_AUDIO'));
    for (const p of FORBIDDEN) ok(`does not declare ${p}`, !perms.some(x => x === p || x === 'android.permission.' + p));
    ok('only expected permissions (RECORD_AUDIO, INTERNET, ACCESS_NETWORK_STATE)', perms.every(p => ['android.permission.RECORD_AUDIO', 'android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE'].includes(p)), perms.join(', '));
    ok('cloud backup of app data is off (allowBackup="false")', /android:allowBackup="false"/.test(man));
    ok('cleartext traffic is off', /android:usesCleartextTraffic="false"/.test(man));
    ok('microphone hardware is optional', /android\.hardware\.microphone"[^>]*android:required="false"/.test(man));
    ok('manifest is already configured (running configure again changes nothing)', configureManifest(man).replace(/\s+/g, ' ') === man.replace(/\s+/g, ' '));
  }
  const web = read('app/src/main/assets/public/BUILD-MANIFEST.json'), mf = path.join(ROOT, 'dist/BUILD-MANIFEST.json');
  ok('bundled web app exists (run native:prepare then cap sync android)', !!web);
  if (web && fs.existsSync(mf)) ok('bundled web app is the current dist/ build', web === fs.readFileSync(mf, 'utf8'));
  ok('the app loads only bundled files (no server.url)', !/"url"\s*:\s*"https?:/.test(read('app/src/main/assets/capacitor.config.json') ?? ''));
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || 'android');
  if (!fs.existsSync(dir)) { console.error(`${dir} not found. Run "npx cap add android" first (see docs/ANDROID_SETUP.md).`); process.exit(1); }
  const r = check(dir); for (const x of r) console.log(`${x.pass ? 'PASS' : 'FAIL'} ${x.name}${x.pass || !x.detail ? '' : ' (' + x.detail + ')'}`);
  const bad = r.filter(x => !x.pass).length; console.log(bad ? `${bad} check(s) failed` : 'all file checks passed (this does not prove the app builds or runs)'); process.exit(bad ? 1 : 0);
}
