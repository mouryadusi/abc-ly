import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { configurePlist, configure, WANTED, FORBIDDEN, MIC_REASON } from '../scripts/ios-configure.mjs';
import { prepare } from '../scripts/native-prepare.mjs';
const ROOT = path.resolve(import.meta.dirname, '..');
// Shape of the Info.plist Capacitor generates (written from the template's layout; the real file is only produced on a Mac).
const TEMPLATE = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDisplayName</key>
	<string>ABC LY</string>
	<key>UISupportedInterfaceOrientations</key>
	<array>
		<string>UIInterfaceOrientationPortrait</string>
	</array>
	<key>NSCameraUsageDescription</key>
	<string>left over</string>
	<key>UIViewControllerBasedStatusBarAppearance</key>
	<true/>
</dict>
</plist>
`;
const keys = xml => [...xml.matchAll(/<key>([^<]+)<\/key>/g)].map(m => m[1]);

test('capacitor config: valid bundle id, serves the built folder, no remote server', () => {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
  assert.match(c.appId, /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/i);
  assert.equal(c.webDir, 'dist');
  assert.equal(c.server, undefined, 'the app must load only bundled files, never a remote URL');
});
test('plist: sets the microphone reason, orientations and encryption flag; removes unwanted permissions', () => {
  const out = configurePlist(TEMPLATE), k = keys(out);
  assert.equal(new Set(k).size, k.length, 'no duplicate keys');
  for (const key of Object.keys(WANTED)) assert.ok(k.includes(key), key);
  for (const key of FORBIDDEN) assert.ok(!k.includes(key), key);
  assert.ok(out.includes(MIC_REASON));
  assert.match(out, /ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
  assert.ok(k.includes('CFBundleDisplayName'), 'unrelated keys are kept');
  assert.match(out, /UISupportedInterfaceOrientations~ipad<\/key>\s*<array>(<string>[^<]+<\/string>){4}/);
});
test('plist: running twice gives the same file', () => { const once = configurePlist(TEMPLATE); assert.equal(configurePlist(once), once); });
test('plist: refuses a file it does not understand', () => assert.throws(() => configurePlist('<plist></plist>'), /expected shape/));
test('configure writes plist, privacy manifest, icon and splash into an app folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-ios-'));
  fs.writeFileSync(path.join(dir, 'Info.plist'), TEMPLATE);
  fs.mkdirSync(path.join(dir, 'Assets.xcassets/Splash.imageset'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'Assets.xcassets/Splash.imageset/splash-2732x2732.png'), 'x');
  const r = configure(dir);
  assert.ok(r.splash);
  assert.ok(fs.existsSync(path.join(dir, 'PrivacyInfo.xcprivacy')));
  const set = JSON.parse(fs.readFileSync(path.join(dir, 'Assets.xcassets/AppIcon.appiconset/Contents.json'), 'utf8'));
  assert.equal(set.images[0].size, '1024x1024');
  assert.ok(fs.statSync(path.join(dir, 'Assets.xcassets/Splash.imageset/splash-2732x2732.png')).size > 1000);
  assert.throws(() => configure(path.join(dir, 'nope')), /cap add ios/);
});
test('privacy manifest: no tracking, no collected data', () => {
  const x = fs.readFileSync(path.join(ROOT, 'native/ios/PrivacyInfo.xcprivacy'), 'utf8');
  assert.match(x, /NSPrivacyTracking<\/key>\s*<false\/>/); assert.match(x, /NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
});
test('icon is 1024 square with no transparency (App Store rule); launch image is present', () => {
  const dims = f => { const b = fs.readFileSync(path.join(ROOT, 'native/ios', f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), colour: b[25] }; };
  const i = dims('AppIcon-1024.png'); assert.deepEqual([i.w, i.h], [1024, 1024]); assert.equal(i.colour, 2, 'RGB, no alpha channel');
  assert.equal(dims('Splash-2732.png').w, 2732);
});
test('the web app asks for no permission the iOS app does not declare, and loads nothing remote', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const js = walk(path.join(ROOT, 'web/js')).concat(walk(path.join(ROOT, 'src'))).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  assert.ok(!/geolocation|getUserMedia\(\{\s*video|contacts|Notification\.requestPermission|navigator\.share/.test(js));
  assert.equal((js.match(/getUserMedia\(/g) || []).length, 1, 'the microphone is requested in exactly one place (parent voice recording)');
});
test('native:prepare builds the bundle the shell serves', () => {
  const r = prepare(); assert.ok(r.files > 50); assert.ok(fs.existsSync(path.join(ROOT, 'dist/web/index.html')));
});
