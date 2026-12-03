// Applies ABC LY's iOS settings to the Xcode project that `npx cap add ios` generates. Run it on the Mac after
// `cap add ios`; it is safe to run again. It only edits what the app needs: permissions, orientations,
// the privacy manifest, the app icon and the launch background. Nothing here needs a signing identity.
//   node scripts/ios-configure.mjs [path-to-ios/App/App]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const MIC_REASON = 'ABC LY uses the microphone only when a grown-up chooses to record a letter sound for their child. Recordings stay on this device.';
const BOTH = ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const val = v => typeof v === 'boolean' ? (v ? '<true/>' : '<false/>') : Array.isArray(v) ? `<array>${v.map(x => `<string>${x}</string>`).join('')}</array>` : `<string>${esc(v)}</string>`;
// The settings the app sets itself. Anything else in the plist is left as Capacitor wrote it.
export const WANTED = {
  NSMicrophoneUsageDescription: MIC_REASON,
  ITSAppUsesNonExemptEncryption: false,
  UIRequiresFullScreen: false,
  'UISupportedInterfaceOrientations': ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
  'UISupportedInterfaceOrientations~ipad': BOTH,
  UIViewControllerBasedStatusBarAppearance: true,
};
// Permissions the app must never ask for: it has no camera, location, contacts, photos or tracking features.
export const FORBIDDEN = ['NSCameraUsageDescription', 'NSLocationWhenInUseUsageDescription', 'NSLocationAlwaysUsageDescription', 'NSContactsUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSPhotoLibraryAddUsageDescription', 'NSUserTrackingUsageDescription', 'NSBluetoothAlwaysUsageDescription', 'NSFaceIDUsageDescription'];

export function configurePlist(xml) {
  const removeKey = k => { xml = xml.replace(new RegExp(`\\s*<key>${k}</key>\\s*(<array>[\\s\\S]*?</array>|<string>[\\s\\S]*?</string>|<true/>|<false/>)`), ''); };
  for (const k of [...Object.keys(WANTED), ...FORBIDDEN]) removeKey(k);
  const block = Object.entries(WANTED).map(([k, v]) => `\t<key>${k}</key>\n\t${val(v)}\n`).join('');
  if (!/<\/dict>\s*<\/plist>\s*$/.test(xml)) throw new Error('Info.plist is not in the expected shape');
  return xml.replace(/<\/dict>\s*<\/plist>\s*$/, `${block}</dict>\n</plist>\n`);
}

export function configure(appDir) {
  const plist = path.join(appDir, 'Info.plist');
  if (!fs.existsSync(plist)) throw new Error(`${plist} not found. Run "npx cap add ios" first.`);
  fs.writeFileSync(plist, configurePlist(fs.readFileSync(plist, 'utf8')));
  fs.copyFileSync(path.join(ROOT, 'native/ios/PrivacyInfo.xcprivacy'), path.join(appDir, 'PrivacyInfo.xcprivacy'));
  const icons = path.join(appDir, 'Assets.xcassets/AppIcon.appiconset');
  fs.mkdirSync(icons, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'native/ios/AppIcon-1024.png'), path.join(icons, 'AppIcon-512@2x.png'));
  fs.writeFileSync(path.join(icons, 'Contents.json'), JSON.stringify({ images: [{ filename: 'AppIcon-512@2x.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }, null, 2) + '\n');
  const splash = path.join(appDir, 'Assets.xcassets/Splash.imageset');
  if (fs.existsSync(splash)) for (const f of fs.readdirSync(splash)) if (f.endsWith('.png')) fs.copyFileSync(path.join(ROOT, 'native/ios/Splash-2732.png'), path.join(splash, f));
  return { plist, icons, splash: fs.existsSync(splash) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { const r = configure(path.resolve(process.argv[2] || 'ios/App/App')); console.log('configured', r.plist, r.splash ? '(icon, splash, privacy manifest, permissions)' : '(icon, privacy manifest, permissions; no Splash.imageset found)'); console.log('Add PrivacyInfo.xcprivacy to the App target in Xcode if it is not listed there yet.'); }
  catch (e) { console.error('ios-configure failed:', e.message); process.exit(1); }
}
