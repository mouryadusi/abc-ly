// Checks a generated Capacitor iOS project against what ABC LY requires. Run it on the Mac after
// `cap add ios`, `npm run native:configure` and `cap sync ios`, and again before every archive.
//   npm run ios:check [-- path/to/ios]       exit code 1 if anything fails
// It reads files only. It cannot tell you the app builds, signs or runs: that needs Xcode.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { checkBundle } from './bundle-check.mjs';
import { configurePlist, WANTED, FORBIDDEN } from './ios-configure.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keysOf = xml => [...xml.matchAll(/<key>([^<]+)<\/key>/g)].map(m => m[1]);

export function check(iosDir) {
  const out = [], ok = (name, pass, detail = '') => out.push({ name, pass: !!pass, detail });
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
  const app = path.join(iosDir, 'App/App'), proj = path.join(iosDir, 'App/App.xcodeproj/project.pbxproj');
  const read = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  ok('Xcode project exists', fs.existsSync(proj), proj);
  const pbx = read(proj) ?? '';
  const ids = [...new Set([...pbx.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].map(m => m[1].trim()))];
  ok('bundle identifier matches capacitor.config.json', ids.length === 1 && ids[0] === cfg.appId, `project: ${ids.join(', ') || 'none'}; config: ${cfg.appId}`);
  ok('no placeholder bundle identifier', !ids.some(i => /example|com\.company|ionic/i.test(i)), ids.join(', '));
  ok('targets iPhone and iPad', /TARGETED_DEVICE_FAMILY = "1,2";/.test(pbx), 'TARGETED_DEVICE_FAMILY');
  ok('deployment target is set', /IPHONEOS_DEPLOYMENT_TARGET = \d+/.test(pbx));
  // Version and build number: Apple rejects an upload whose build number was used before. EXPECT_VERSION / EXPECT_BUILD pin the values for a release.
  const vers = [...new Set([...pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(m => m[1].trim()))], builds = [...new Set([...pbx.matchAll(/CURRENT_PROJECT_VERSION = ([^;]+);/g)].map(m => m[1].trim()))];
  ok('one marketing version is set in every configuration', vers.length === 1, vers.join(', ') || 'none'); ok('one build number is set in every configuration', builds.length === 1, builds.join(', ') || 'none');
  if (process.env.EXPECT_VERSION) ok(`marketing version is ${process.env.EXPECT_VERSION}`, vers[0] === process.env.EXPECT_VERSION, vers.join(', '));
  if (process.env.EXPECT_BUILD) ok(`build number is ${process.env.EXPECT_BUILD}`, builds[0] === process.env.EXPECT_BUILD, builds.join(', '));
  const plist = read(path.join(app, 'Info.plist')); ok('Info.plist exists', !!plist);
  if (plist) {
    const k = keysOf(plist);
    for (const key of Object.keys(WANTED)) ok(`Info.plist has ${key}`, k.includes(key));
    for (const key of FORBIDDEN) ok(`Info.plist does not have ${key}`, !k.includes(key));
    ok('Info.plist is already configured (running configure again changes nothing)', configurePlist(plist) === plist);
    ok('no custom URL schemes or exceptions to App Transport Security', !/CFBundleURLTypes|NSAppTransportSecurity|NSAllowsArbitraryLoads/.test(plist));
  }
  const pm = read(path.join(app, 'PrivacyInfo.xcprivacy'));
  ok('privacy manifest exists and declares no tracking', !!pm && /NSPrivacyTracking<\/key>\s*<false\/>/.test(pm));
  ok('privacy manifest is part of the Xcode project', /PrivacyInfo\.xcprivacy/.test(pbx));
  const icon = path.join(app, 'Assets.xcassets/AppIcon.appiconset');
  // The icon can be missing in an installed app or in App Store Connect for four separate reasons; each is checked on its own.
  let cj = null; try { cj = JSON.parse(read(path.join(icon, 'Contents.json')) ?? ''); } catch { /* reported below */ }
  const imgs = cj?.images ?? [], files = imgs.map(i => i.filename).filter(Boolean);
  ok('icon set: Contents.json exists, parses and lists at least one image file', !!cj && files.length > 0, 'Contents.json');
  ok('icon set: every file Contents.json lists exists', files.length > 0 && files.every(f => fs.existsSync(path.join(icon, f))), files.filter(f => !fs.existsSync(path.join(icon, f))).join(', '));
  const big = imgs.find(i => i.size === '1024x1024' && i.filename), png = big && fs.existsSync(path.join(icon, big.filename)) ? fs.readFileSync(path.join(icon, big.filename)) : null;
  ok('app icon is 1024x1024 with no alpha', !!png && png.readUInt32BE(16) === 1024 && png.readUInt32BE(20) === 1024 && png[25] === 2);
  ok('app icon is not blank (a flat image compresses to almost nothing)', !!png && png.length > 8000, png ? `${png.length} bytes` : 'no 1024 icon');
  const names = [...pbx.matchAll(/ASSETCATALOG_COMPILER_APPICON_NAME = "?([^";]+)"?;/g)].map(m => m[1]);
  ok('the Xcode project points its build settings at the AppIcon set (ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon in every configuration)', names.length >= 1 && names.every(n => n === 'AppIcon'), names.join(',') || 'setting not found');
  // The bundled web app must be the current build, not an old copy.
  const pub = path.join(app, 'public'), mf = path.join(ROOT, 'dist/BUILD-MANIFEST.json'), pmf = path.join(pub, 'BUILD-MANIFEST.json');
  ok('bundled web app exists (run native:prepare then cap sync ios)', fs.existsSync(pmf), pmf);
  if (fs.existsSync(pmf) && fs.existsSync(mf)) ok('bundled web app is the current dist/ build', fs.readFileSync(pmf, 'utf8') === fs.readFileSync(mf, 'utf8'));
  // Start-up: every file the page, its redirect, styles and modules need is present under Capacitor's no-extension rule (see bundle-check.mjs).
  if (fs.existsSync(pmf)) { const bad = checkBundle(pub).filter(x => !x.pass); ok('start-up files in public/: entry redirect, imports, exports, syntax and content all check out', bad.length === 0, bad.slice(0, 3).map(x => x.name).join('; ')); }
  ok('web debugging is not switched on for release (ios.webContentsDebuggingEnabled)', !/webContentsDebuggingEnabled"\s*:\s*true/.test(read(path.join(app, 'capacitor.config.json')) ?? '') && cfg.ios?.webContentsDebuggingEnabled !== true);
  ok('the app loads only bundled files (no server.url in the generated config)', !/"url"\s*:\s*"https?:/.test(read(path.join(app, 'capacitor.config.json')) ?? ''));
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || 'ios');
  if (!fs.existsSync(dir)) { console.error(`${dir} not found. Run "npx cap add ios" first (see docs/IOS_SETUP.md).`); process.exit(1); }
  const r = check(dir); for (const x of r) console.log(`${x.pass ? 'PASS' : 'FAIL'} ${x.name}${x.pass || !x.detail ? '' : ' (' + x.detail + ')'}`);
  const bad = r.filter(x => !x.pass).length; console.log(bad ? `${bad} check(s) failed` : 'all file checks passed (this does not prove the app builds or runs)'); process.exit(bad ? 1 : 0);
}
