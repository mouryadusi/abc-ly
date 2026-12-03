# Outstanding blockers (2026-12-02)

See also `RELEASE_READINESS_2026-12-02.md` (status by area) and `BACKEND_AUTH_ASSESSMENT.md`.

Verdict: **NOT READY for App Store submission.**

## Needs your Mac / Xcode (no account required)
- Install Capacitor packages and generate `ios/` (`docs/IOS_SETUP.md` steps 3-6). Not possible in the Linux sandbox: package installs are blocked and there is no Xcode.
- Build and run on iPhone and iPad Simulators; check the 12-point WKWebView list in `IOS_SETUP.md`.
- Run `npm run native:configure` against the real generated project and confirm the plist, icon, launch image and privacy manifest in Xcode.
- VoiceOver, Dynamic Type, Reduce Motion, dark mode, rotation, Split View checks.
- Decide whether WebKit storage is durable enough or progress needs a native store.

## Needs your Apple Developer account
- Final bundle id, signing team, provisioning, real-device installs, TestFlight.
- App Store Connect app record, privacy nutrition label, age rating, Kids Category selection, screenshots from the real app, App Review notes, archive validation and upload.

## Needs other people
- Educator review of handwriting stroke order: 0 of 178 characters approved. The app does not claim otherwise and the build refuses unapproved stroke data.
- Native-speaker review of Telugu, Hindi and Arabic UI text; word lists are drafts.
- Legal review of the privacy policy; terms of use are not written.
- Recorded native-speaker audio (currently device voices only).

## Not built (and not claimed)
- Accounts, cloud sync, Supabase in production (SQL only tested on local PostgreSQL), payments / IAP, push notifications, Android project.

## Unproven
- GitHub Actions workflows have never run.
- Everything in the browser suite ran in headless Chromium, not Safari or WKWebView.
