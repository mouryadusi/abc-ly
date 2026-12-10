import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { check } from '../scripts/ios-check.mjs'; import { configure } from '../scripts/ios-configure.mjs'; import { build } from '../scripts/build.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
// A synthetic stand-in for the project `cap add ios` makes (the real one can only be generated on a Mac).
const PLIST = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n\t<key>CFBundleDisplayName</key>\n\t<string>ABC LY</string>\n</dict>\n</plist>\n`;
function fake(id = cfg.appId) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-ios-')), app = path.join(d, 'App/App');
  fs.mkdirSync(path.join(d, 'App/App.xcodeproj'), { recursive: true }); fs.mkdirSync(app, { recursive: true });
  fs.writeFileSync(path.join(d, 'App/App.xcodeproj/project.pbxproj'), `PRODUCT_BUNDLE_IDENTIFIER = ${id};\nTARGETED_DEVICE_FAMILY = "1,2";\nIPHONEOS_DEPLOYMENT_TARGET = 15.0;\nMARKETING_VERSION = 1.0;\nCURRENT_PROJECT_VERSION = 3;\nASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;\nPrivacyInfo.xcprivacy in Resources\n`);
  fs.writeFileSync(path.join(app, 'Info.plist'), PLIST); return d;
}
test('a project that has not been configured fails the checks that matter', () => {
  const d = fake(), r = check(d); const failed = r.filter(x => !x.pass).map(x => x.name);
  assert.ok(failed.some(n => /NSMicrophoneUsageDescription/.test(n))); assert.ok(failed.some(n => /privacy manifest exists/.test(n))); assert.ok(failed.some(n => /icon/.test(n)));
  fs.rmSync(d, { recursive: true });
});
test('after configure and sync every file check passes', () => {
  const d = fake(); configure(path.join(d, 'App/App'));
  const pub = path.join(d, 'App/App/public'); build(path.join(ROOT, 'dist')); fs.mkdirSync(pub, { recursive: true }); fs.cpSync(path.join(ROOT, 'dist'), pub, { recursive: true })   // what `cap sync` does: the whole web build is copied in;
  const bad = check(d).filter(x => !x.pass); assert.deepEqual(bad, []); fs.rmSync(d, { recursive: true });
});
test('wrong bundle id, stale bundled app, remote server and extra permissions are each caught', () => {
  let d = fake('com.example.app'); configure(path.join(d, 'App/App')); assert.ok(check(d).some(x => !x.pass && /bundle identifier/.test(x.name))); fs.rmSync(d, { recursive: true });
  d = fake(); configure(path.join(d, 'App/App')); const p = path.join(d, 'App/App/Info.plist');
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('</dict>', '\t<key>NSCameraUsageDescription</key>\n\t<string>x</string>\n</dict>'));
  assert.ok(check(d).some(x => !x.pass && /NSCameraUsageDescription/.test(x.name)));
  fs.mkdirSync(path.join(d, 'App/App/public'), { recursive: true }); fs.writeFileSync(path.join(d, 'App/App/public/BUILD-MANIFEST.json'), '{"old":1}');
  fs.writeFileSync(path.join(d, 'App/App/capacitor.config.json'), '{"server":{"url":"https://example.com"}}');
  const names = check(d).filter(x => !x.pass).map(x => x.name); assert.ok(names.some(n => /current dist/.test(n)) && names.some(n => /bundled files/.test(n))); fs.rmSync(d, { recursive: true });
});

test('a public/ folder whose root page redirects to a folder (the white-screen cause) fails the iOS check', () => {
  const d = fake(); configure(path.join(d, 'App/App')); build(path.join(ROOT, 'dist')); const pub = path.join(d, 'App/App/public'), idx = path.join(pub, 'index.html'); fs.mkdirSync(pub, { recursive: true }); fs.cpSync(path.join(ROOT, 'dist'), pub, { recursive: true });
  fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replaceAll('web/index.html', 'web/'));
  assert.ok(check(d).some(x => !x.pass && /start-up files/.test(x.name) && /redirect/.test(x.detail)), 'the redirect to "web/" must be reported'); fs.rmSync(d, { recursive: true });
});

test('version and build number are checked against the values pinned for a release', () => {
  const d = fake(); configure(path.join(d, 'App/App'));
  process.env.EXPECT_VERSION = '1.0'; process.env.EXPECT_BUILD = '3'; let r = check(d); assert.ok(r.find(x => /build number is 3/.test(x.name))?.pass); assert.ok(r.find(x => /marketing version is 1.0/.test(x.name))?.pass);
  process.env.EXPECT_BUILD = '4'; r = check(d); assert.equal(r.find(x => /build number is 4/.test(x.name))?.pass, false);
  delete process.env.EXPECT_VERSION; delete process.env.EXPECT_BUILD; fs.rmSync(d, { recursive: true });
});

test('each way the app icon can go missing is caught on its own (invisible-logo causes)', () => {
  const edit = fn => { const d = fake(); configure(path.join(d, 'App/App')); fn(d, path.join(d, 'App/App/Assets.xcassets/AppIcon.appiconset'), path.join(d, 'App/App.xcodeproj/project.pbxproj')); const f = check(d).filter(x => !x.pass).map(x => x.name); fs.rmSync(d, { recursive: true }); return f; };
  assert.ok(edit((d, ic) => fs.rmSync(path.join(ic, 'Contents.json'))).some(n => /Contents\.json exists/.test(n)), 'missing Contents.json');
  assert.ok(edit((d, ic) => fs.rmSync(path.join(ic, 'AppIcon-512@2x.png'))).some(n => /every file Contents\.json lists exists/.test(n)), 'listed file missing');
  assert.ok(edit((d, ic) => fs.writeFileSync(path.join(ic, 'Contents.json'), JSON.stringify({ images: [{ idiom: 'universal', platform: 'ios', size: '1024x1024' }] }))).some(n => /lists at least one image file/.test(n)), 'entry without a filename');
  assert.ok(edit((d, ic) => { const f = path.join(ic, 'AppIcon-512@2x.png'), b = fs.readFileSync(f); b[25] = 6; fs.writeFileSync(f, b); }).some(n => /1024x1024 with no alpha/.test(n)), 'alpha/format');
  assert.ok(edit((d, ic) => fs.writeFileSync(path.join(ic, 'AppIcon-512@2x.png'), fs.readFileSync(path.join(ic, 'AppIcon-512@2x.png')).subarray(0, 2000))).some(n => /not blank|no alpha/.test(n)), 'truncated or blank file');
  assert.ok(edit((d, ic, pbx) => fs.writeFileSync(pbx, fs.readFileSync(pbx, 'utf8').replace('ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;', 'ASSETCATALOG_COMPILER_APPICON_NAME = Other;'))).some(n => /points its build settings/.test(n)), 'wrong icon set name');
  assert.ok(edit((d, ic, pbx) => fs.writeFileSync(pbx, fs.readFileSync(pbx, 'utf8').replace('ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;\n', ''))).some(n => /points its build settings/.test(n)), 'setting absent');
});
