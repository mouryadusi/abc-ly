import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { check } from '../scripts/android-check.mjs'; import { configure, configureManifest } from '../scripts/android-configure.mjs'; import { build } from '../scripts/build.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
// A synthetic stand-in for what `cap add android` writes (the real project can only be generated with the Android toolchain installed).
const MANIFEST = `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <application\n        android:allowBackup="true"\n        android:icon="@mipmap/ic_launcher"\n        android:label="@string/app_name"\n        android:theme="@style/AppTheme">\n        <activity android:name=".MainActivity" android:exported="true"/>\n    </application>\n\n    <uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n</manifest>\n`;
function fake(id = cfg.appId) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-and-')); fs.mkdirSync(path.join(d, 'app/src/main'), { recursive: true });
  fs.writeFileSync(path.join(d, 'app/src/main/AndroidManifest.xml'), MANIFEST);
  fs.writeFileSync(path.join(d, 'app/build.gradle'), `android {\n  namespace "${id}"\n  defaultConfig {\n    applicationId "${id}"\n    versionCode 1\n    versionName "0.3.0"\n  }\n}\n`); return d;
}
test('an unconfigured project fails on permissions and backup', () => {
  const d = fake(), bad = check(d).filter(x => !x.pass).map(x => x.name);
  assert.ok(bad.some(n => /CAMERA/.test(n)) && bad.some(n => /LOCATION/.test(n)) && bad.some(n => /allowBackup/.test(n)) && bad.some(n => /RECORD_AUDIO/.test(n))); fs.rmSync(d, { recursive: true });
});
test('configure removes forbidden permissions, adds the microphone, turns backup off, and is idempotent', () => {
  const d = fake(); configure(d); const m = fs.readFileSync(path.join(d, 'app/src/main/AndroidManifest.xml'), 'utf8');
  assert.doesNotMatch(m, /CAMERA|ACCESS_FINE_LOCATION/); assert.match(m, /RECORD_AUDIO/); assert.match(m, /allowBackup="false"/); assert.match(m, /usesCleartextTraffic="false"/);
  assert.equal((m.match(/allowBackup/g) ?? []).length, 1); assert.equal(configureManifest(m).replace(/\s+/g, ' '), m.replace(/\s+/g, ' '));
  const pub = path.join(d, 'app/src/main/assets/public'); build(path.join(ROOT, 'dist')); fs.mkdirSync(pub, { recursive: true }); fs.copyFileSync(path.join(ROOT, 'dist/BUILD-MANIFEST.json'), path.join(pub, 'BUILD-MANIFEST.json'));
  assert.deepEqual(check(d).filter(x => !x.pass), []); fs.rmSync(d, { recursive: true });
});
test('wrong application id and a remote server url are caught', () => {
  let d = fake('com.example.app'); configure(d); assert.ok(check(d).some(x => !x.pass && /applicationId|placeholder/.test(x.name))); fs.rmSync(d, { recursive: true });
  d = fake(); configure(d); fs.mkdirSync(path.join(d, 'app/src/main/assets'), { recursive: true }); fs.writeFileSync(path.join(d, 'app/src/main/assets/capacitor.config.json'), '{"server":{"url":"https://example.com"}}');
  assert.ok(check(d).some(x => !x.pass && /bundled files/.test(x.name))); fs.rmSync(d, { recursive: true });
});
