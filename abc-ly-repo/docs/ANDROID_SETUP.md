# Android setup — project NOT GENERATED

No Android project exists in this repository. Nothing has been built or run on Android. This environment has no Android SDK, Gradle, JDK, emulator, or network access to the Capacitor packages.

## What is prepared (tested only against synthetic stand-ins)
| Item | Purpose | Tested |
|---|---|---|
| `scripts/android-configure.mjs` | After `cap add android`: manifest keeps only the microphone permission (optional hardware), removes forbidden permissions, `allowBackup="false"`, no cleartext traffic. Idempotent | `test/android-check.test.mjs` against a fake manifest |
| `scripts/android-check.mjs` | File checks: application id, version, permissions, backup, bundled web build is current, no `server.url` | same |
| `capacitor.config.json` | `appId` placeholder `app.abcly.learn`; choose your own before `cap add` | – |

## Steps (a Mac, Windows or Linux computer with Android Studio)
1. Install JDK 17+, Android Studio and an SDK platform; Node 20+.
2. `npm install --save-dev --save-exact @capacitor/core @capacitor/cli @capacitor/android`; commit `package-lock.json`.
3. `npm run native:prepare` → `npx cap add android` → `npm run android:configure` → `npx cap sync android` → `npm run android:check`.
4. Open `android/` in Android Studio; run on an emulator and a real phone and tablet (checklist: `REAL_DEVICE_QA_CHECKLIST.md`).
5. Release: create your own upload keystore (never commit it), build a signed `.aab`, upload to Google Play Console. Google Play Families Policy applies to apps for children; review it before choosing the target audience.
6. Check the Play Console target API level requirement for the current year before building.

## Needs from you
Android SDK/Studio, a keystore, a Google Play developer account, real devices. Status: **class C, blocked** (`RELEASE_READINESS.md`).
