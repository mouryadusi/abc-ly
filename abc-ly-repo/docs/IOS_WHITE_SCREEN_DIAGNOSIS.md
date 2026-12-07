# iPhone white screen: diagnosis and fix (6 Dec 2026)

## What I could and could not verify
I worked from this repository on Linux. I do **not** have your Mac project (`ios/`, the SwiftUI files, your Capacitor 9.1.0 install), no iOS Simulator and no iPhone. So the root cause below is a **strongly supported hypothesis, reproduced in an emulation of Capacitor's file handler, not proven in WKWebView**. Step 3 tells you how to prove it on your phone in two minutes.

## Most likely root cause
`dist/index.html` (the page Capacitor loads first, copied to `ios/App/App/public/index.html`) contained only:

    <meta http-equiv="refresh" content="0; url=web/">

Capacitor's iOS file handler answers a request whose path has **no file extension** with the **root `index.html`**, so that single-page-app routes work. The redirect target `web/` has no extension, so the WebView asked for `capacitor://localhost/web/`, was handed the root page again, redirected again, and looped. `web/index.html`, the modules and the content were never requested, so nothing could draw, and no error was ever produced: a white screen. Archive validation checks signing and metadata, not whether the page runs, which is why Build 1 and Build 2 uploaded fine and stayed white. Both builds had the same entry page.

Evidence:
- The root page in every build since the web build was added is the `web/` redirect (`scripts/build.mjs`, before this fix).
- Reproduced under the rule above (`test/capacitor-entry.e2e.cjs`, "control" cases): the old redirect never requests `web/js/app.js` and requests the root page repeatedly; the fixed build reaches the first screen.
- An independent report of the same failure shape in Capacitor: a page that navigates to an extensionless path "gets stuck in an infinite loop reloading the contents of `index.html` on a different path" ([Ionic forum](https://forum.ionicframework.com/t/load-html-from-a-file-without-an-extension/249933)). I could not open Capacitor's own source (`Router.swift`) from here to quote the rule; check it in your `node_modules/@capacitor/ios/Capacitor/Capacitor/` if you want to confirm.

## The fix
`scripts/build.mjs`: the root page now redirects to the explicit file `web/index.html`, which has an extension and is served as that file. Nothing else about the app's layout changed, so every relative import and content path is unchanged.

## Other changes that make a failure visible instead of white
- `web/boot-guard.js` (plain script, loaded first): shows a "ABC LY could not start" screen with the stage, the failing file path and a short error when a file fails to load, a script throws or a promise is rejected before the app has started; after 20 s without finishing it reports the stage it is stuck at (it only reports, it never pretends the app started). It never reads saved data, and error text is cut at the first quote mark and URL queries are removed (a JSON error can quote stored data; tested).
- `web/js/app.js`: reports stages (`storage`, `content`, `extras`, `audio-index`, `screen`), records content-load failures to the local diagnostics (no child data), and handles a rejected `boot()`.
- `scripts/bundle-check.mjs` (`npm run bundle:check -- <folder>`): checks the entry redirect, every page/style/font reference, every static import and imported name, ES-module syntax and the content files, applying Capacitor's no-extension rule. `npm run native:prepare` now fails if the build would not start, and `npm run ios:check` runs it against `ios/App/App/public`.
- `ios:check` also checks the marketing version and build number (`EXPECT_VERSION=1.0 EXPECT_BUILD=3 npm run ios:check`) and that web debugging is not switched on for release.
- Fixed while doing this: `boot-guard.js` was missing from the build file list (caught by the new checker before it shipped), and the build's import-graph regex ignored multi-line imports (affected preload hints only).

## Steps on your Mac (Node 24)
1. Copy the changed files in (or `git apply ABC-LY-WHITESCREEN-FIX.patch`) into `~/ABC-LY-TestFlight/source/abc-ly-repo`. Back up first.
2. `npm test` and `npm run native:prepare` (this now refuses to continue if the build cannot start), then `npx cap sync ios`.
3. Prove the entry page before archiving: `cat ios/App/App/public/index.html` must contain `url=web/index.html`; run `node scripts/bundle-check.mjs ios/App/App/public` (expect "all checks passed").
4. In Xcode: Product > Clean Build Folder; **delete the old app from the iPhone/Simulator**; run on a Simulator first. You should see the ABC LY setup screen.
5. If it is still wrong, there are two outcomes:
   - A cream "ABC LY could not start" screen: read its stage and file lines; send them to me.
   - A completely white screen with **no** panel: then the page itself is not being served, which means the problem is in the native shell, not the web files. Send me `ios/App/App/App.swift`, `CapacitorView.swift`, `Info.plist` and `ios/App/App/capacitor.config.json`.
6. Web Inspector (Simulator or a device run from Xcode, not TestFlight builds): iPhone Settings > Safari > Advanced > Web Inspector on; on the Mac Safari > Settings > Advanced > "Show features for web developers"; Develop menu > your device/Simulator > ABC LY. From iOS 16.4 the web view must be inspectable: temporarily add `"ios": { "webContentsDebuggingEnabled": true }` to `capacitor.config.json`, run, and **remove it before archiving** (`ios:check` fails if it is left on). Native logs: Xcode > Debug area > console, or Console.app filtered on the device.

## Version and build
Set Version 1.0 and Build 3 in Xcode (target App > General > Identity), then `EXPECT_VERSION=1.0 EXPECT_BUILD=3 npm run ios:check`. I cannot set these because your Xcode project is not in this repository. Apple rejects a repeated build number, so 3 must not have been used.

## Not done / not verified
WKWebView behaviour, real-device launch, TestFlight launch. The premium visual redesign requested in the same brief was not redone this round (the earlier redesign is in place); doing it blind without seeing the app on a phone would risk new regressions.
