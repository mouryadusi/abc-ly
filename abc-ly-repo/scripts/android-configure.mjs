// Applies ABC LY's Android settings to the project `npx cap add android` generates. Safe to run again. It edits only the manifest:
// the one permission the app needs (microphone, for a grown-up recording a letter sound), no cloud backup of children's data,
// and no cleartext (http) traffic. It cannot sign or build anything.
//   node scripts/android-configure.mjs [path-to-android]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
// Android permissions the app must never declare: it has no camera, location, contacts, storage, phone or advertising features.
export const FORBIDDEN = ['CAMERA', 'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'READ_CONTACTS', 'WRITE_CONTACTS', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_AUDIO', 'READ_PHONE_STATE', 'READ_SMS', 'SEND_SMS', 'GET_ACCOUNTS', 'com.google.android.gms.permission.AD_ID', 'POST_NOTIFICATIONS', 'BLUETOOTH_CONNECT', 'ACTIVITY_RECOGNITION'];
export function configureManifest(xml) {
  if (!/<manifest[\s>]/.test(xml) || !/<application[\s>]/.test(xml)) throw new Error('AndroidManifest.xml is not in the expected shape');
  for (const p of FORBIDDEN) xml = xml.replace(new RegExp(`\\s*<uses-permission[^>]*android:name="(?:android\\.permission\\.)?${p.replace(/\./g, '\\.')}"[^>]*/>`, 'g'), '');
  xml = xml.replace(/\s*<uses-permission[^>]*android:name="android\.permission\.RECORD_AUDIO"[^>]*\/>/g, '');
  xml = xml.replace(/(<\/application>)/, '$1\n\n    <uses-permission android:name="android.permission.RECORD_AUDIO" />');
  // The microphone is optional hardware as far as the store is concerned: tablets without one must still install the app.
  if (!/android\.hardware\.microphone/.test(xml)) xml = xml.replace(/(<uses-permission android:name="android\.permission\.RECORD_AUDIO" \/>)/, '$1\n    <uses-feature android:name="android.hardware.microphone" android:required="false" />');
  const set = (attr, value) => { xml = xml.replace(new RegExp(`(<application[^>]*?)\\s+${attr.replace(':', '\\:')}="[^"]*"`), '$1'); xml = xml.replace(/<application/, `<application\n        ${attr}="${value}"`); };
  set('android:allowBackup', 'false'); set('android:usesCleartextTraffic', 'false');
  return xml;
}
export function configure(androidDir) {
  const f = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
  if (!fs.existsSync(f)) throw new Error(`${f} not found. Run "npx cap add android" first.`);
  fs.writeFileSync(f, configureManifest(fs.readFileSync(f, 'utf8'))); return f;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { console.log('configured', configure(path.resolve(process.argv[2] || 'android'))); } catch (e) { console.error('android-configure failed:', e.message); process.exit(1); }
}
