# iOS setup (Capacitor)

**Status: prepared, not built.** The Linux environment this was written in has no macOS, Xcode or network access to the
Capacitor packages, so no `ios/` Xcode project exists in the repository yet and nothing here has run on a Simulator or an
iPhone. Everything below is the procedure to produce and verify the app on a Mac. What was checked on Linux is listed in
`IOS_QA_REPORT.md`.

## What the repository already contains

| File | Purpose |
|---|---|
| `capacitor.config.json` | Bundle id `app.abcly.learn` (placeholder, see below), app name, `webDir: dist`, no remote `server` block |
| `scripts/native-prepare.mjs` | Runs the content gates and builds `dist/`, the folder the app bundles (`npm run native:prepare`) |
| `scripts/ios-configure.mjs` | After `cap add ios`: sets Info.plist (microphone reason, orientations, encryption flag), removes permissions the app must not have, installs the privacy manifest, app icon and launch image (`npm run native:configure`) |
| `native/ios/AppIcon-1024.png`, `Splash-2732.png`, `PrivacyInfo.xcprivacy` | Icon (square, no alpha), launch image, privacy manifest (no tracking, no collected data) |
| `web/js/core.js` `app.native` | Detects the shell; the service worker is skipped there because every file is already bundled |

## Decide first
- **Bundle identifier.** `app.abcly.learn` is a placeholder. Use a reverse-domain name you control and own in your Apple
  Developer account, change `appId` in `capacitor.config.json` before `cap add ios`, and never change it after release.
- **Team.** You need an Apple Developer Program membership to sign, run on a device and upload.

## Steps on the Mac (Xcode, Node 18+, CocoaPods or Swift Package Manager as your Capacitor version requires)
1. `git clone` the repo, `cd abc-ly-repo`, check out the branch.
2. `npm test` (should pass without any install; the project has no runtime dependencies).
3. `npm install --save-dev @capacitor/core @capacitor/cli @capacitor/ios` and commit `package.json` plus the lockfile. Do this once, and check the Capacitor release notes for the minimum Xcode and iOS versions of the version you get.
4. `npm run native:prepare`
5. `npx cap add ios` (creates `ios/`), then `npm run native:configure`
6. `npx cap sync ios`, then `npm run ios:check` (verifies bundle id, permissions, privacy manifest, icon and that the bundled app is the current build; it reads files only), then `npx cap open ios`
7. In Xcode, select the **App** target:
   - Signing & Capabilities: tick *Automatically manage signing*, choose your Team. Add no capabilities (no push, no IAP, no Sign in with Apple until those features are built).
   - General: Display name `ABC LY`, bundle id as decided, Version `0.3.0` (or the release version), Build `1`, Devices *iPhone + iPad*, deployment target: the lowest iOS your Capacitor version supports.
   - Confirm `PrivacyInfo.xcprivacy` is listed under the App target's *Copy Bundle Resources*; add it if not.
   - Confirm `AppIcon` shows the ABC LY icon and the launch screen shows the cream background with the logo.
8. Run on an iPhone Simulator, an iPad Simulator, then a real iPhone and iPad (see the test list below).
9. Archive: *Product → Destination → Any iOS Device*, *Product → Archive*, then *Distribute App → App Store Connect → Upload*, or use *Validate App* first.

`ios/` should be committed once generated, apart from `Pods/`, `build/` and `DerivedData`. Re-run `native:prepare` and
`cap sync ios` whenever web code changes; re-run `native:configure` after any `cap update`.

## Permissions
The only permission the app declares is the **microphone**, used when a grown-up records a letter sound in the parent area.
Camera, location, contacts, photos, Bluetooth, Face ID and tracking keys are removed by `ios-configure` and checked by
`test/native.test.mjs`. Audio recordings stay in the app's own storage (IndexedDB) and are never uploaded.

## Things to check on the Mac that Linux cannot tell us
These are the known risks of running a web app in `WKWebView` and must be tested, not assumed.

1. **Writing canvas**: finger and Apple Pencil drawing is smooth; the page does not scroll or rubber-band while drawing; no text-selection or magnifier popups; palm rejection acceptable on iPad.
2. **Safe areas** on notch/Dynamic Island iPhones and on iPad in both orientations and Split View. The CSS uses `env(safe-area-inset-*)` and `viewport-fit=cover`.
3. **Fonts and shaping**: Telugu, Devanagari and Arabic render with the bundled fonts, Arabic joins and mirrors correctly.
4. **Microphone prompt**: appears only when recording is started in the parent area; denial shows the in-app message; recordings play back.
5. **Speech voices**: which Telugu/Hindi/Arabic voices exist on the device varies; the app says when none is installed.
6. **Storage durability**: the child data lives in WebKit `localStorage` and IndexedDB. iOS can clear web storage for apps in unusual low-storage situations. Test deletion/reinstall behaviour, and test the Export/Restore backup flow. If persistence proves unreliable, move progress to a native store (this is the main reason a native plugin might be justified).
7. **Offline**: Airplane mode, cold start; all four languages load (files are bundled, no network is needed).
8. **Parent gate and time limits**: gate cannot be bypassed with the back swipe, app switching or backgrounding; the daily limit continues correctly after the app is suspended and resumed, and across midnight.
9. **VoiceOver, Dynamic Type, Reduce Motion, dark mode**: not tested anywhere yet.
10. **Memory and performance** on the oldest supported device, especially with the confetti and the writing canvas.
11. **Lifecycle**: backgrounding mid-lesson, incoming call, rotation, and low battery mode.
12. **App upgrade**: install an older build, then a newer one over it, and check that saved children survive.

## What still needs an Apple Developer account
Signing, provisioning profiles, device installs, TestFlight, App Store Connect record, privacy nutrition label entry, age
rating questionnaire, screenshots (must be taken from the real app), review notes, and the final upload.
