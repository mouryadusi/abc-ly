import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { check } from '../scripts/ios-check.mjs'; import { configure } from '../scripts/ios-configure.mjs'; import { build } from '../scripts/build.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
// A synthetic stand-in for the project `cap add ios` makes (the real one can only be generated on a Mac).
const PLIST = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n\t<key>CFBundleDisplayName</key>\n\t<string>ABC LY</string>\n</dict>\n</plist>\n`;
function fake(id = cfg.appId) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-ios-')), app = path.join(d, 'App/App');
  fs.mkdirSync(path.join(d, 'App/App.xcodeproj'), { recursive: true }); fs.mkdirSync(app, { recursive: true });
  fs.writeFileSync(path.join(d, 'App/App.xcodeproj/project.pbxproj'), `PRODUCT_BUNDLE_IDENTIFIER = ${id};\nTARGETED_DEVICE_FAMILY = "1,2";\nIPHONEOS_DEPLOYMENT_TARGET = 15.0;\nPrivacyInfo.xcprivacy in Resources\n`);
  fs.writeFileSync(path.join(app, 'Info.plist'), PLIST); return d;
}
test('a project that has not been configured fails the checks that matter', () => {
  const d = fake(), r = check(d); const failed = r.filter(x => !x.pass).map(x => x.name);
  assert.ok(failed.some(n => /NSMicrophoneUsageDescription/.test(n))); assert.ok(failed.some(n => /privacy manifest exists/.test(n))); assert.ok(failed.some(n => /icon/.test(n)));
  fs.rmSync(d, { recursive: true });
});
test('after configure and sync every file check passes', () => {
  const d = fake(); configure(path.join(d, 'App/App'));
  const pub = path.join(d, 'App/App/public'); build(path.join(ROOT, 'dist')); fs.mkdirSync(pub, { recursive: true }); fs.copyFileSync(path.join(ROOT, 'dist/BUILD-MANIFEST.json'), path.join(pub, 'BUILD-MANIFEST.json'));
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
