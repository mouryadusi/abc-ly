# Android setup — NOT GENERATED

No Android project exists in this repository. Nothing here has been built or run on Android.

Why: the environment that produced this work had no Android SDK, no Gradle and no network installs, and no device or emulator. `capacitor.config.json` and `scripts/native-prepare.mjs` prepare the web payload for Capacitor; the shell itself is not generated.

## What you need
- A computer with Node 22, JDK 17 and Android Studio (SDK platform and build tools).
- `npm i @capacitor/core @capacitor/cli @capacitor/android` (pin exact versions, commit the lockfile).
- A Google Play developer account and an upload keystore you create and keep (never commit it) before any store build.

## Steps
1. `npm run native:prepare` (copies the web build into the shell's web directory).
2. `npx cap add android`, then `npx cap sync android`.
3. Open `android/` in Android Studio, run on an emulator and a real phone.
4. Check: offline start, service worker skipped inside the shell (`app.native`), microphone permission text, back button, Arabic/Hebrew RTL, TalkBack, 360 px phones, stylus tracing.
5. Build a signed release bundle (`.aab`) with your own keystore.

## Status
Not generated, not built, not tested on any Android device. Treat Android as blocked (class C in `RELEASE_READINESS.md`).
